import { BadRequestException, ValidationError } from '@nestjs/common';

// Nest – ValidationPipe exceptionFactory: builds the standard 400 body with one message per invalid field
export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
  const fieldErrors: Record<string, string> = {};
  for (const error of errors) {
    const firstMessage = Object.values(error.constraints ?? {})[0];
    if (firstMessage) {
      fieldErrors[error.property] = firstMessage;
    }
  }
  return new BadRequestException({ statusCode: 400, message: 'Validation failed', fieldErrors });
}
