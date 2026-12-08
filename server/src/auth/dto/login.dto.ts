import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

// Nest – DTO validation: the global ValidationPipe rejects a bad body with 400 before the controller runs
export class LoginDto {
  @ApiProperty({ example: 'admin@helpdesk.test' })
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @ApiProperty({ example: 'Password123!' })
  @IsNotEmpty({ message: 'Password is required' })
  password: string;
}
