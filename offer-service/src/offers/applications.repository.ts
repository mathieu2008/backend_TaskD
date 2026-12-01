import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from '../database/database.module.js';
import {
  AlreadyAppliedError, CannotApplyToOwnTaskError, NotCollaboratorError,
  ProfileIncompleteError, TaskNotFoundError, TaskNotOpenError,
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
}