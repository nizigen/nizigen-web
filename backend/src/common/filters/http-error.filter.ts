import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest<{
      traceId?: string;
      currentUser?: { userId: string };
      params?: Record<string, string>;
      path?: string;
    }>();
    const traceId = request?.traceId ?? "n/a";
    const ownerUserId = request?.currentUser?.userId ?? null;
    const moduleName = request?.params?.module ?? request?.path?.split("/")[3] ?? "unknown";

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message = typeof payload === "string" ? payload : (payload as { message?: string }).message ?? exception.message;

      // eslint-disable-next-line no-console
      console.error(JSON.stringify({ traceId, ownerUserId, module: moduleName, status, error: message }));

      response.status(status).json({
        error: {
          code: message,
          message,
          traceId
        }
      });
      return;
    }

    // Temporary server-side logging for backend bring-up.
    // eslint-disable-next-line no-console
    console.error("UNHANDLED_EXCEPTION", { traceId, ownerUserId, module: moduleName, exception });

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "INTERNAL_ERROR",
        traceId
      }
    });
  }
}
