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

    // 1. NestJS HttpException — preserve status + code as before.
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message =
        typeof payload === "string" ? payload : (payload as { message?: string }).message ?? exception.message;
      // eslint-disable-next-line no-console
      console.error(JSON.stringify({ traceId, ownerUserId, module: moduleName, status, error: message }));
      response.status(status).json({ error: { code: message, message, traceId } });
      return;
    }

    const errName = (exception as { constructor?: { name?: string } } | null)?.constructor?.name ?? "";

    // 2. Prisma validation (e.g. unknown enum) — surface as 400 instead of crashing the request.
    if (errName === "PrismaClientValidationError") {
      const message = (exception as { message?: string })?.message ?? "BAD_REQUEST";
      const firstLine = message.split("\n").map((l) => l.trim()).find((l) => l.length > 0) ?? "BAD_REQUEST";
      // eslint-disable-next-line no-console
      console.error(JSON.stringify({ traceId, ownerUserId, module: moduleName, status: 400, error: firstLine }));
      response.status(HttpStatus.BAD_REQUEST).json({
        error: { code: "VALIDATION_FAILED", message: firstLine, traceId }
      });
      return;
    }

    // 3. Prisma known errors — uniqueness (P2002) → 409, not found (P2025) → 404, others → 400.
    if (errName === "PrismaClientKnownRequestError") {
      const code = (exception as { code?: string }).code ?? "P0000";
      const status =
        code === "P2002"
          ? HttpStatus.CONFLICT
          : code === "P2025"
            ? HttpStatus.NOT_FOUND
            : HttpStatus.BAD_REQUEST;
      // eslint-disable-next-line no-console
      console.error(JSON.stringify({ traceId, ownerUserId, module: moduleName, status, error: code }));
      response.status(status).json({ error: { code, message: code, traceId } });
      return;
    }

    // 4. Last-resort 500 — keep so genuinely unexpected bugs are still surfaced (with traceId).
    // eslint-disable-next-line no-console
    console.error("UNHANDLED_EXCEPTION", { traceId, ownerUserId, module: moduleName, exception });
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: { code: "INTERNAL_ERROR", message: "INTERNAL_ERROR", traceId }
    });
  }
}
