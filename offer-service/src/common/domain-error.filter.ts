import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { DomainError } from './domain-error.js';

const statusByCode: Record<string, number> = {
  INVALID_BUDGET: 400,
  NOT_DELEGATOR: 403,
  OFFER_NOT_FOUND: 404,
  NOT_OFFER_OWNER: 403,
  TOO_MANY_TASKS: 409,
  TASK_NAME_TAKEN: 409,
  INVALID_DEADLINE: 400,
  UNKNOWN_SKILL: 400,
};

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const status = statusByCode[error.code] ?? 400;
    http.getResponse().status(status).json({
      type: error.code,
      title: error.message,
      status,
      instance: http.getRequest().url,
    });
  }
}
