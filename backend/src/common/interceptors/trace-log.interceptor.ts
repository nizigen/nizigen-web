import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { randomUUID } from "crypto";
import { Observable, tap } from "rxjs";

@Injectable()
export class TraceLogInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startedAt = Date.now();
    const req = context.switchToHttp().getRequest<{
      method: string;
      path: string;
      originalUrl?: string;
      params?: Record<string, string>;
      currentUser?: { userId: string };
      traceId?: string;
    }>();
    const res = context.switchToHttp().getResponse<{ setHeader: (k: string, v: string) => void; statusCode: number }>();

    const traceId = req.traceId ?? randomUUID();
    req.traceId = traceId;
    res.setHeader("x-trace-id", traceId);
    const moduleName = req.params?.module ?? req.path.split("/")[3] ?? "unknown";

    return next.handle().pipe(
      tap({
        next: () => {
          // eslint-disable-next-line no-console
          console.log(
            JSON.stringify({
              traceId,
              ownerUserId: req.currentUser?.userId ?? null,
              module: moduleName,
              route: req.originalUrl ?? req.path,
              method: req.method,
              statusCode: res.statusCode,
              latencyMs: Date.now() - startedAt
            })
          );
        }
      })
    );
  }
}
