import type {
  TicketCategory,
  TicketPriority,
  TicketSort,
  TicketStatus,
} from '../features/tickets/types'

// Day 6 – `as const` makes these readonly tuples of exact strings; `satisfies` checks each one is a valid union member
export const TICKET_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const satisfies readonly TicketStatus[]
export const TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const satisfies readonly TicketPriority[]
export const TICKET_CATEGORIES = ['billing', 'technical', 'account', 'other'] as const satisfies readonly TicketCategory[]
export const TICKET_SORTS = ['newest', 'oldest', 'dueDate', 'updated'] as const satisfies readonly TicketSort[]

// Day 6 – Record<Union, string>: TypeScript errors if a label is missing for any status
export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  billing: 'Billing',
  technical: 'Technical',
  account: 'Account',
  other: 'Other',
}

export const SORT_LABELS: Record<TicketSort, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  dueDate: 'Due date',
  updated: 'Recently updated',
}

// Tickets per page in the list
export const PAGE_SIZE = 8

// Day 30 – stale times (ms) for the query cache: how long a copy counts as fresh before it is refetched in the background.
// Agents almost never change; customers can be added by anyone at any time
export const AGENTS_STALE_TIME = 5 * 60 * 1000
export const CUSTOMERS_STALE_TIME = 30 * 1000
