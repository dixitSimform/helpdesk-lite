import { ApiProperty } from '@nestjs/swagger';
import { TicketCategory, TicketPriority, TicketStatus } from '@prisma/client';
import { IsEnum, IsInt, IsISO8601, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { AgentRequiredForUrgent } from '../validators/agent-required-for-urgent.validator.js';
import { IsNotPastDate } from '../validators/is-not-past-date.validator.js';
import { oneOf } from './enum-message.js';

// HTTP – PUT replaces the whole resource, so every editable field is required (agentId and dueDate may be null, but not missing)
export class ReplaceTicketDto {
  @ApiProperty({ minLength: 5, maxLength: 120 })
  @MaxLength(120, { message: 'Subject must be at most 120 characters' })
  @MinLength(5, { message: 'Subject must be at least 5 characters' })
  @IsString({ message: 'Subject is required' })
  subject: string;

  @ApiProperty({ minLength: 20 })
  @MinLength(20, { message: 'Description must be at least 20 characters' })
  @IsString({ message: 'Description is required' })
  description: string;

  @ApiProperty({ enum: TicketStatus })
  @IsEnum(TicketStatus, oneOf('status', TicketStatus))
  status: TicketStatus;

  @ApiProperty({ enum: TicketPriority })
  @IsEnum(TicketPriority, oneOf('priority', TicketPriority))
  priority: TicketPriority;

  @ApiProperty({ enum: TicketCategory })
  @IsEnum(TicketCategory, oneOf('category', TicketCategory))
  category: TicketCategory;

  @ApiProperty()
  @IsInt({ message: 'Customer is required' })
  customerId: number;

  @ApiProperty({ nullable: true, type: Number, description: 'Agent id, or null for unassigned' })
  // Nest – ValidateIf: null is allowed (unassigned) unless the ticket is urgent; a missing key still fails IsInt
  @ValidateIf((dto: ReplaceTicketDto) => dto.priority === 'urgent' || dto.agentId !== null)
  @IsInt({ message: 'Agent is required (use null for unassigned)' })
  @AgentRequiredForUrgent()
  agentId: number | null;

  @ApiProperty({ nullable: true, type: String, description: 'ISO date (today or later), or null for none' })
  @ValidateIf((dto: ReplaceTicketDto) => dto.dueDate !== null)
  @IsNotPastDate()
  @IsISO8601({}, { message: 'Due date must be an ISO date like 2027-01-15 (or null for none)' })
  dueDate: string | null;
}
