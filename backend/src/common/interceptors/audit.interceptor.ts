import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable } from "rxjs";

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{
      currentUser?: { userId: string };
      body?: Record<string, unknown>;
    }>();

    const userId = req.currentUser?.userId;
    if (userId && req.body && typeof req.body === "object") {
      if (!req.body.createdByUserId) {
        req.body.createdByUserId = userId;
      }
      req.body.updatedByUserId = userId;
      if (!req.body.ownerUserId) {
        req.body.ownerUserId = userId;
      }
    }

    return next.handle();
  }
}
