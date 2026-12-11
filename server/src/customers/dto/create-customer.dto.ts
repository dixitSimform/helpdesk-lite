import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { NormalizeEmail } from './normalize-email.js';

// Nest – DTO validation: decorators run bottom-up, so the rule listed last is the one reported first
export class CreateCustomerDto {
  @ApiProperty({ minLength: 2, maxLength: 80, example: 'Lena Fischer' })
  @Length(2, 80, { message: 'Name must be 2 to 80 characters' })
  @IsString({ message: 'Name is required' })
  name: string;

  @ApiProperty({ example: 'lena.fischer@example.test', description: 'Stored lower-cased' })
  @IsEmail({}, { message: 'Enter a valid email address' })
  @NormalizeEmail()
  email: string;

  @ApiPropertyOptional({ maxLength: 120, example: 'Fischer GmbH' })
  @IsOptional()
  @MaxLength(120, { message: 'Company must be at most 120 characters' })
  @IsString({ message: 'Company must be text' })
  company?: string;
}
