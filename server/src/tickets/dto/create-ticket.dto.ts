import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TicketCategory, TicketPriority } from '@prisma/client';
import { IsEnum, IsInt, IsISO8601, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { AgentRequiredForUrgent } from '../validators/agent-required-for-urgent.validator.js';
import { IsNotPastDate } from '../validators/is-not-past-date.validator.js';
import { oneOf } from './enum-message.js';

// Nest – DTO validation: decorators run bottom-up, so the rule listed last is the one reported first
export class CreateTicketDto {
  @ApiProperty({ minLength: 5, maxLength: 120, example: 'Printer integration stopped working' })
  @MaxLength(120, { message: 'Subject must be at most 120 characters' })
  @MinLength(5, { message: 'Subject must be at least 5 characters' })
  @IsString({ message: 'Subject is required' })
  subject: string;

  @ApiProperty({ minLength: 20, example: 'Labels no longer print from the dashboard since yesterday.' })
  @MinLength(20, { message: 'Description must be at least 20 characters' })
  @IsString({ message: 'Description is required' })
  description: string;

  @ApiProperty({ enum: TicketPriority })
  @IsEnum(TicketPriority, oneOf('priority', TicketPriority))
  priority: TicketPriority;

  @ApiProperty({ enum: TicketCategory })
  @IsEnum(TicketCategory, oneOf('category', TicketCategory))
  category: TicketCategory;

  @ApiProperty({ example: 1 })
  @IsInt({ message: 'Customer is required' })
  customerId: number;

  @ApiPropertyOptional({ nullable: true, example: 2, description: 'Agent id, or null/omitted for unassigned' })
  // Nest – ValidateIf: skip the rules when agentId is missing or null, unless the ticket is urgent (then the agent is required)
  @ValidateIf((dto: CreateTicketDto) => dto.priority === 'urgent' || (dto.agentId !== undefined && dto.agentId !== null))
  @IsInt({ message: 'Agent must be a whole number' })
  @AgentRequiredForUrgent()
  agentId?: number | null;

  @ApiPropertyOptional({ nullable: true, example: '2027-01-15', description: 'ISO date, today or later' })
  @ValidateIf((dto: CreateTicketDto) => dto.dueDate !== undefined && dto.dueDate !== null)
  @IsNotPastDate()
  @IsISO8601({}, { message: 'Due date must be an ISO date like 2027-01-15' })
  dueDate?: string | null;
}
