import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from '../database/database.module.js';
import {
  AlreadyAppliedError, CannotApplyToOwnTaskError, NotCollaboratorError,
  ProfileIncompleteError, TaskNotFoundError, TaskNotOpenError,
} from '../common/domain-error.js';
import {
  ApplicationAlreadyDecidedError, ApplicationNotFoundError, InvalidAmountError,
  NoPlacesLeftError, NotOfferOwnerError,
} from '../common/domain-error.js';

@Injectable()
export class ApplicationsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async create(taskId: string, collaboratorId: string, message?: string) {
    const task = await this.pool.query(
      `SELECT t.status, t.deadline, o.delegator_id
         FROM offer.tasks t JOIN offer.offers o ON o.id = t.offer_id
        WHERE t.id = $1`,
      [taskId],
    );
    if (task.rowCount === 0) throw new TaskNotFoundError();
    const t = task.rows[0];
    if (t.status !== "published" || new Date(t.deadline) <= new Date()) throw new TaskNotOpenError();
    if (t.delegator_id === collaboratorId) throw new CannotApplyToOwnTaskError();

    const profile = await this.pool.query(
      `SELECT
         EXISTS (SELECT 1 FROM identity.collaborators WHERE user_id = $1) AS is_collaborator,
         EXISTS (SELECT 1 FROM identity.job_profiles WHERE collaborator_id = $1) AS has_job_profile,
         EXISTS (SELECT 1 FROM identity.cvs WHERE collaborator_id = $1) AS has_cv`,
      [collaboratorId],
    );
    const p = profile.rows[0];
    if (!p.is_collaborator) throw new NotCollaboratorError();
    if (!p.has_job_profile || !p.has_cv) throw new ProfileIncompleteError();

    try {
      const { rows } = await this.pool.query(
        `INSERT INTO offer.applications (collaborator_id, task_id, motivation_message)
         VALUES ($1, $2, $3)
         RETURNING collaborator_id, task_id, status, applied_at`,
        [collaboratorId, taskId, message ?? null],
      );
      const r = rows[0];
      return { collaboratorId: r.collaborator_id, taskId: r.task_id, status: r.status, appliedAt: r.applied_at };
    } catch (error: any) {
      if (error.code === "23505") throw new AlreadyAppliedError();
      throw error;
    }
  }
  async decide(
    taskId: string, collaboratorId: string, delegatorId: string,
    decision: { status: "selected" | "rejected"; agreedAmount?: number; rejectionReason?: string },
  ) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      // Verrou sur la tâche : deux décisions simultanées passent l'une après l'autre
      const task = await client.query(
        `SELECT t.min_budget, t.max_budget, t.places_count, o.delegator_id
           FROM offer.tasks t JOIN offer.offers o ON o.id = t.offer_id
          WHERE t.id = $1 FOR UPDATE OF t`,
        [taskId],
      );
      if (task.rowCount === 0) throw new TaskNotFoundError();
      const t = task.rows[0];
      if (t.delegator_id !== delegatorId) throw new NotOfferOwnerError();

      const application = await client.query(
        `SELECT status FROM offer.applications
          WHERE task_id = $1 AND collaborator_id = $2 FOR UPDATE`,
        [taskId, collaboratorId],
      );
      if (application.rowCount === 0) throw new ApplicationNotFoundError();
      if (application.rows[0].status !== "sent") throw new ApplicationAlreadyDecidedError();

      if (decision.status === "rejected") {
        await client.query(
          `UPDATE offer.applications
              SET status = 'rejected', decided_at = now(), rejection_reason = $3
            WHERE task_id = $1 AND collaborator_id = $2`,
          [taskId, collaboratorId, decision.rejectionReason ?? null],
        );
      } else {
        const amount = decision.agreedAmount;
        if (amount === undefined || amount < Number(t.min_budget) || amount > Number(t.max_budget)) {
          throw new InvalidAmountError();
        }
        const taken = await client.query(
          `SELECT count(*)::int AS n FROM offer.applications
            WHERE task_id = $1 AND status = 'selected'`,
          [taskId],
        );
        if (taken.rows[0].n >= t.places_count) throw new NoPlacesLeftError();

        await client.query(
          `UPDATE offer.applications
              SET status = 'selected', decided_at = now(), agreed_amount = $3
            WHERE task_id = $1 AND collaborator_id = $2`,
          [taskId, collaboratorId, amount],
        );
        // Dernière place prise : la tâche passe à « assigned », sinon « selecting »
        const nextStatus = taken.rows[0].n + 1 >= t.places_count ? "assigned" : "selecting";
        await client.query("UPDATE offer.tasks SET status = $2 WHERE id = $1", [taskId, nextStatus]);
      }

      const { rows } = await client.query(
        `SELECT collaborator_id, task_id, status, agreed_amount, decided_at, rejection_reason
           FROM offer.applications WHERE task_id = $1 AND collaborator_id = $2`,
        [taskId, collaboratorId],
      );
      await client.query("COMMIT");

      const r = rows[0];
      return {
        collaboratorId: r.collaborator_id, taskId: r.task_id, status: r.status,
        agreedAmount: r.agreed_amount === null ? null : Number(r.agreed_amount),
        decidedAt: r.decided_at, rejectionReason: r.rejection_reason,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
