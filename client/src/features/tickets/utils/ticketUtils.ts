import type {
  Ticket,
  TicketPriority,
  TicketStatus,
  TicketWithRelations,
} from '../types'

// Day 2 – reduce: turns a list of tickets into ONE object of counts. Every status starts at 0, so none is ever missing
export function countByStatus(tickets: readonly Ticket[]): Record<TicketStatus, number> {
  const initial: Record<TicketStatus, number> = { open: 0, in_progress: 0, resolved: 0, closed: 0 }
  return tickets.reduce((counts, ticket) => ({ ...counts, [ticket.status]: counts[ticket.status] + 1 }), initial)
}

// Same rule as the server's /tickets/stats: past its due date and still being worked on
// Day 1 – primitive vs reference: Dates are compared by their number of milliseconds, never with ===
export function isOverdue(ticket: Ticket, now: Date): boolean {
  const isActive = ticket.status === 'open' || ticket.status === 'in_progress'
  // Day 1 – `&&` short-circuits: a ticket with no due date never reaches the Date comparison
  return isActive && ticket.dueDate !== null && new Date(ticket.dueDate).getTime() < now.getTime()
}

// Day 1 – switch: lower number = more urgent, so sorting ascending puts urgent tickets first
export function priorityRank(priority: TicketPriority): number {
  switch (priority) {
    case 'urgent':
      return 0
    case 'high':
      return 1
    case 'medium':
      return 2
    case 'low':
      return 3
  }
}

interface TicketFilterCriteria {
  status?: TicketStatus
  priority?: TicketPriority
  q?: string
}

// Day 2 – higher-order function: it RETURNS a function, so `tickets.filter(makeTicketFilter({ status: 'open' }))` just works
export function makeTicketFilter({ status, priority, q }: TicketFilterCriteria) {
  const search = q?.trim().toLowerCase() ?? ''

  return (ticket: Ticket): boolean => {
    // Day 1 – a criterion that wasn't given (undefined) matches every ticket
    const matchesStatus = status === undefined || ticket.status === status
    const matchesPriority = priority === undefined || ticket.priority === priority
    const matchesSearch =
      search === '' ||
      ticket.subject.toLowerCase().includes(search) ||
      ticket.description.toLowerCase().includes(search)
    return matchesStatus && matchesPriority && matchesSearch
  }
}

// Day 2 – optional chaining `?.` stops at null; `??` then supplies the fallback text
export function getAgentName(ticket: TicketWithRelations): string {
  return ticket.agent?.name ?? 'Unassigned'
}

// Day 1 – spread: copy every field, then replace one. The original ticket is not touched
// Day 7 – generic: pass in a TicketWithRelations and get a TicketWithRelations back (not just a Ticket)
export function withStatus<T extends Ticket>(ticket: T, status: TicketStatus): T {
  return { ...ticket, status }
}

// The biggest id the database (a 32-bit integer) can hold
const MAX_TICKET_ID = 2_147_483_647

// Day 19 – route params are always strings (or undefined), so `/tickets/abc` and `/tickets/1.5` have to be rejected by hand
// Day 6 – narrowing: the result is a real positive integer or `undefined`, never NaN
export function parseTicketId(raw: string | undefined): number | undefined {
  // The regex stops values Number() would accept but that are not ids: "", " 5", "1e3", "0x10", "-2", "1.5"
  if (raw === undefined || !/^[1-9]\d*$/.test(raw)) return undefined
  const id = Number(raw)
  return id <= MAX_TICKET_ID ? id : undefined
}

// Day 6 – narrowing `unknown`: router state is untyped (`any`), so check its shape by hand before trusting it.
// Day 20 – router state: pages pass a one-time message along with a redirect as `{ notice: 'Ticket created' }`
export function readNotice(state: unknown): string | undefined {
  if (typeof state === 'object' && state !== null && 'notice' in state && typeof state.notice === 'string') {
    return state.notice
  }
  return undefined
}
