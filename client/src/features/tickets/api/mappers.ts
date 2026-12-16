import { getAgentName, isOverdue, priorityRank } from '../utils/ticketUtils'
import type {
  CreateTicketRequest,
  TicketFormValues,
  TicketReplaceValues,
  ReplaceTicketRequest,
  TicketView,
  TicketWithRelations,
} from '../types'

// Day 24 – data transformation: the raw API ticket goes in, the shape the UI wants comes out. Components never see the raw DTO
// `now` is a parameter (not read inside) so the result is predictable and testable
export function toTicketView(dto: TicketWithRelations, now: Date = new Date()): TicketView {
  return {
    // Day 1 – spread: keep every field of the DTO, then add the derived ones
    ...dto,
    isOverdue: isOverdue(dto, now),
    agentName: getAgentName(dto),
    priorityRank: priorityRank(dto.priority),
  }
}

// Day 24 – data transformation (the other direction): form strings → the numbers and nulls the API validates
// '' means "not chosen", which the API wants as null (an empty string would fail validation)
export function toCreateRequest(values: TicketFormValues): CreateTicketRequest {
  return {
    subject: values.subject.trim(),
    description: values.description.trim(),
    priority: values.priority,
    category: values.category,
    customerId: Number(values.customerId),
    agentId: values.agentId === '' ? null : Number(values.agentId),
    dueDate: values.dueDate === '' ? null : values.dueDate,
  }
}

export function toReplaceRequest(values: TicketReplaceValues): ReplaceTicketRequest {
  return { ...toCreateRequest(values), status: values.status }
}

// Day 24 – data transformation (the way back, for Edit): the ticket's numbers and nulls → the strings the form's inputs hold
export function toFormValues(ticket: TicketView): TicketFormValues {
  return {
    subject: ticket.subject,
    description: ticket.description,
    priority: ticket.priority,
    category: ticket.category,
    customerId: String(ticket.customerId),
    agentId: ticket.agentId === null ? '' : String(ticket.agentId),
    // The API sends a full ISO timestamp; <input type="date"> wants only "YYYY-MM-DD"
    dueDate: ticket.dueDate === null ? '' : ticket.dueDate.slice(0, 10),
  }
}
