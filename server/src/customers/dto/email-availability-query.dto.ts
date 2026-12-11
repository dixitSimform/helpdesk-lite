import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';
import { NormalizeEmail } from './normalize-email.js';

// HTTP – query param: GET /customers/email-availability?email=lena@example.test
export class EmailAvailabilityQueryDto {
  @ApiProperty({ example: 'lena.fischer@example.test' })
  @IsEmail({}, { message: 'Enter a valid email address' })
  @NormalizeEmail()
  email: string;
}
