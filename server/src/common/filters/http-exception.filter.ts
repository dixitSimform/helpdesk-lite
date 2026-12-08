import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';

// The error shape from docs/PROJECT.md §5; fieldErrors only appears on validation errors
export interface ErrorBody {
  statusCode: number;
  message: string;
  fieldErrors?: Record<string, string>;
}

// Nest – exception filter: @Catch() with no argument catches every error, so no response can leave in a different shape
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      response.status(status).json(this.toBody(status, exception.getResponse()));
      return;
    }

    // HTTP – 500: log the real error on the server, tell the client nothing about it
    this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    const body: ErrorBody = { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }

  // Nest puts either a string or an object (message may be a string or an array) in getResponse()
  private toBody(status: number, payload: string | object): ErrorBody {
    if (typeof payload === 'string') {
      return { statusCode: status, message: payload };
    }
    const { message, fieldErrors } = payload as { message?: string | string[]; fieldErrors?: Record<string, string> };
    const text = Array.isArray(message) ? message.join(', ') : (message ?? 'Error');
    return fieldErrors ? { statusCode: status, message: text, fieldErrors } : { statusCode: status, message: text };
  }
}
