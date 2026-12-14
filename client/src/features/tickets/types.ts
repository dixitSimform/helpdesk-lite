import type { AgentSummary } from '../agents/types'
import type { CustomerSummary } from '../customers/types'

// Day 6 – union types: only these exact strings are allowed
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TicketCategory = 'billing' | 'technical' | 'account' | 'other'
export type TicketSort = 'newest' | 'oldest' | 'dueDate' | 'updated'

// Day 5 – interface: a ticket as the API returns it. JSON has no Date type, so dates are ISO strings
export interface Ticket {
  id: number
  subject: string
  description: string
  status: TicketStatus
  priority: TicketPriority
  category: TicketCategory
  customerId: number
  agentId: number | null
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

// Day 6 – intersection type: a Ticket AND the nested objects that GET /tickets and GET /tickets/:id add
export type TicketWithRelations = Ticket & {
  customer: CustomerSummary
  agent: AgentSummary | null
}

// What the create/edit form holds. Day 5 – every input's value is a string, even the ids and the date;
// they are turned into numbers / null when the request body is built
export interface TicketFormValues {
  subject: string
  description: string
  priority: TicketPriority
  category: TicketCategory
  customerId: string
  agentId: string
  dueDate: string
}

// Day 5 – optional properties: the list query string, where every filter may be left out
export interface TicketFilters {
  status?: TicketStatus
  priority?: TicketPriority
  category?: TicketCategory
  agentId?: number
  customerId?: number
  q?: string
  sort?: TicketSort
  page?: number
  pageSize?: number
}

// Day 5 – interface: the body of GET /tickets/stats
export interface TicketStats {
  total: number
  byStatus: Record<TicketStatus, number>
  byPriority: Record<TicketPriority, number>
  overdue: number
  unassigned: number
}

// Day 5 – intersection type: what components actually use = the API's ticket + values worked out once in toTicketView
export type TicketView = TicketWithRelations & {
  isOverdue: boolean
  agentName: string
  priorityRank: number
}

// Day 5 – the JSON body of POST /tickets: the form's strings turned into the types the API expects
export interface CreateTicketRequest {
  subject: string
  description: string
  priority: TicketPriority
  category: TicketCategory
  customerId: number
  agentId: number | null
  dueDate: string | null
}

// PUT replaces the whole ticket, so it also needs `status` (the create form has none: new tickets start 'open')
export type ReplaceTicketRequest = CreateTicketRequest & { status: TicketStatus }

// Day 6 – Partial: PATCH sends only the fields that change
export type TicketChanges = Partial<ReplaceTicketRequest>

// The edit form's values: the create form's fields plus the status
export type TicketReplaceValues = TicketFormValues & { status: TicketStatus }
