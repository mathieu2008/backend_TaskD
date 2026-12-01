import { Injectable } from "@nestjs/common";
import { ApplicationsRepository } from './applications.repository.js';

@Injectable()
export class ApplicationsService {
  constructor(private readonly applications: ApplicationsRepository) {}

  apply(taskId: string, collaboratorId: string, message?: string) {
    return this.applications.create(taskId, collaboratorId, message);
  }
  decide(
    taskId: string, collaboratorId: string, delegatorId: string,
    decision: { status: "selected" | "rejected"; agreedAmount?: number; rejectionReason?: string },
  ) {
    return this.applications.decide(taskId, collaboratorId, delegatorId, decision);
  }
}