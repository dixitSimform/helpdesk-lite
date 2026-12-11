import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString, Length } from 'class-validator';

// Nest – DTO validation: there is deliberately no authorId field. forbidNonWhitelisted makes a body that includes one fail with 400,
// so the author can only ever come from the token
export class CreateCommentDto {
  @ApiProperty({ minLength: 1, maxLength: 1000, example: 'I reset the label printer config, please retry.' })
  @Length(1, 1000, { message: 'Comment must be 1 to 1000 characters' })
  @IsString({ message: 'Comment is required' })
  body: string;

  @ApiProperty({ example: false, description: 'Internal notes are for agents only' })
  @IsBoolean({ message: 'Internal must be true or false' })
  internal: boolean;
}
