import { PartialType } from '@nestjs/swagger';
import { ReplaceTicketDto } from './replace-ticket.dto.js';

// HTTP – PATCH changes only what is sent: PartialType copies every rule from ReplaceTicketDto and makes each field optional
// The "urgent needs an agent" rule can't be fully checked here (the DTO doesn't know the stored ticket), so TicketsService re-checks it
export class PatchTicketDto extends PartialType(ReplaceTicketDto) {}
