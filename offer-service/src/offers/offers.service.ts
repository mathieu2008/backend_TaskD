import { Injectable } from "@nestjs/common";
import { InvalidBudgetError } from "../common/domain-error.js";
import { OffersRepository, Offer } from "./offers.repository.js";

@Injectable()
export class OffersService {
  constructor(private readonly offers: OffersRepository) {}

  async create(
    delegatorId: string,
    input: { name: string; minBudget: number; maxBudget: number; description?: string },
  ): Promise<Offer> {
    if (input.minBudget >= input.maxBudget) throw new InvalidBudgetError();
    return this.offers.create({ ...input, delegatorId });
  }
}