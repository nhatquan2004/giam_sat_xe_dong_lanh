import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload =
      exception instanceof HttpException ? exception.getResponse() : null;
    const detail =
      typeof payload === 'object' && payload !== null
        ? (payload as { message?: string | string[]; error?: string })
        : {};

    response.status(status).json({
      statusCode: status,
      message:
        detail.message ??
        (exception instanceof Error
          ? exception.message
          : 'Internal server error'),
      error: detail.error ?? HttpStatus[status],
      timestamp: new Date().toISOString(),
    });
  }
}
