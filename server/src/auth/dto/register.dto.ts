import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, Matches, MinLength } from 'class-validator';

// Nest – DTO validation: decorators run bottom-up, so the first rule listed last is the one reported first
export class RegisterDto {
  @ApiProperty({ minLength: 2, maxLength: 60, example: 'Nina Newagent' })
  @Length(2, 60, { message: 'Name must be 2 to 60 characters' })
  @IsString({ message: 'Name is required' })
  name: string;

  @ApiProperty({ example: 'nina@helpdesk.test' })
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @ApiProperty({ minLength: 8, example: 'Password123' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Password must contain at least one letter and one number',
  })
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @IsString({ message: 'Password is required' })
  password: string;
}
