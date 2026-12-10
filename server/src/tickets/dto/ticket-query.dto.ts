import { ApiPropertyOptional } from '@nestjs/swagger';
import { TicketCategory, TicketPriority, TicketStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { oneOf } from './enum-message.js';

export const TICKET_SORTS = ['newest', 'oldest', 'dueDate', 'updated'] as const;
export type TicketSort = (typeof TICKET_SORTS)[number];

// HTTP – query params: every filter is optional and arrives as a string in ?status=open&agentId=2
// Nest – DTO inheritance: page and pageSize (and their validation) come from PaginationQueryDto
export class TicketQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TicketStatus })
  @IsOptional()
  @IsEnum(TicketStatus, oneOf('status', TicketStatus))
  status?: TicketStatus;

  @ApiPropertyOptional({ enum: TicketPriority })
  @IsOptional()
  @IsEnum(TicketPriority, oneOf('priority', TicketPriority))
  priority?: TicketPriority;

  @ApiPropertyOptional({ enum: TicketCategory })
  @IsOptional()
  @IsEnum(TicketCategory, oneOf('category', TicketCategory))
  category?: TicketCategory;

  @ApiPropertyOptional({ description: 'Only tickets assigned to this agent id' })
  // Nest – class-transformer: "2" (a string from the URL) becomes 2 before validation
  @Type(() => Number)
  @IsOptional()
  @Min(1, { message: 'agentId must be at least 1' })
  @IsInt({ message: 'agentId must be a whole number' })
  agentId?: number;

  @ApiPropertyOptional({ description: 'Only tickets for this customer id' })
  @Type(() => Number)
  @IsOptional()
  @Min(1, { message: 'customerId must be at least 1' })
  @IsInt({ message: 'customerId must be a whole number' })
  customerId?: number;

  @ApiPropertyOptional({ maxLength: 100, description: 'Search text, matched against subject or description' })
  @IsOptional()
  @MaxLength(100, { message: 'q must be at most 100 characters' })
  @IsString({ message: 'q must be text' })
  q?: string;

  @ApiPropertyOptional({ enum: TICKET_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(TICKET_SORTS, { message: `sort must be one of: ${TICKET_SORTS.join(', ')}` })
  sort: TicketSort = 'newest';
}
