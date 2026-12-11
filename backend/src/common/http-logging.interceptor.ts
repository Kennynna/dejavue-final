import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { finalize } from "rxjs";
import { Request, Response } from "express";

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("HTTP");
  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const started = Date.now();
    const requestId = randomUUID();
    response.setHeader("X-Request-Id", requestId);
    return next.handle().pipe(finalize(() => {
      // Route templates avoid logging credentials, request bodies, or query strings.
      this.logger.log({
        requestId, method: request.method,
        route: request.route?.path ?? "unknown",
        durationMs: Date.now() - started,
      });
    }));
  }
}
