import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import type { ErrorBody } from './http-exception.filter.js';

// Nest – exception filter for one error type: turns known Prisma errors into proper HTTP errors
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    // Prisma P2002 – unique constraint failed → HTTP 409 Conflict
    if (exception.code === 'P2002') {
      const field = this.uniqueField(exception);
      const body: ErrorBody = {
        statusCode: HttpStatus.CONFLICT,
        message: `${field} is already in use`,
        fieldErrors: { [field]: `This ${field} is already in use` },
      };
      response.status(HttpStatus.CONFLICT).json(body);
      return;
    }

    // Prisma P2025 – record not found → HTTP 404
    if (exception.code === 'P2025') {
      const body: ErrorBody = { statusCode: HttpStatus.NOT_FOUND, message: 'Record not found' };
      response.status(HttpStatus.NOT_FOUND).json(body);
      return;
    }

    // Any other Prisma error is unexpected: answer 500 without leaking details
    const body: ErrorBody = { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }

  // meta.target lists the columns of the violated unique constraint, e.g. ['email']
  private uniqueField(exception: Prisma.PrismaClientKnownRequestError): string {
    const target = exception.meta?.target;
    if (Array.isArray(target) && typeof target[0] === 'string') {
      return target[0];
    }
    return typeof target === 'string' ? target : 'value';
  }
}
