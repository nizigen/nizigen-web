import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message = typeof payload === "string" ? payload : (payload as { message?: string }).message ?? exception.message;

      response.status(status).json({
        error: {
          code: message,
          message
        }
      });
      return;
    }

    // Temporary server-side logging for backend bring-up.
    // eslint-disable-next-line no-console
    console.error("UNHANDLED_EXCEPTION", exception);

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "INTERNAL_ERROR"
      }
    });
  }
}
