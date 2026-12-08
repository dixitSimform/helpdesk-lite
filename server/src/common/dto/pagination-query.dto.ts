import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

// Nest – DTO: describes and validates the query string (?page=2&pageSize=20) shared by every list endpoint
// Decorators run bottom-up, so @IsInt is listed last to make its message the first one reported
export class PaginationQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  // Nest – class-transformer: query values arrive as strings, so @Type converts them to numbers before validation
  @Type(() => Number)
  @IsOptional()
  @Min(1, { message: 'page must be at least 1' })
  @IsInt({ message: 'page must be a whole number' })
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 10 })
  @Type(() => Number)
  @IsOptional()
  @Max(50, { message: 'pageSize must be at most 50' })
  @Min(1, { message: 'pageSize must be at least 1' })
  @IsInt({ message: 'pageSize must be a whole number' })
  pageSize: number = 10;
}
