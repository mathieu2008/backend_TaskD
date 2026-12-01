import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { PG_POOL } from "../database/database.module.js";
import { NotDelegatorError } from "../common/domain-error.js";

export type Offer = {
  id: string; name: string; minBudget: number; maxBudget: number;
  currency: string; description: string | null; delegatorId: string; createdAt: Date;
};

@Injectable()
export class OffersRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async create(input: {
    name: string; minBudget: number; maxBudget: number;
    description?: string; delegatorId: string;
  }): Promise<Offer> {
    try {
      const { rows } = await this.pool.query(
        `INSERT INTO offer.offers (name, min_budget, max_budget, description, delegator_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, min_budget, max_budget, currency, description, delegator_id, created_at`,
        [input.name, input.minBudget, input.maxBudget, input.description ?? null, input.delegatorId],
      );
      const r = rows[0];
      return {
        id: r.id, name: r.name,
        minBudget: Number(r.min_budget), maxBudget: Number(r.max_budget),
        currency: r.currency, description: r.description,
        delegatorId: r.delegator_id, createdAt: r.created_at,
      };
    } catch (error: any) {
      if (error.code === "23503") throw new NotDelegatorError(); // clé étrangère
      throw error;
    }
  }
}