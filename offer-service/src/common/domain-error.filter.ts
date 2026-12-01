import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { DomainError } from "./domain-error.js";

const statusByCode: Record<string, number> = {
  INVALID_BUDGET: 400,
  NOT_DELEGATOR: 403,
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