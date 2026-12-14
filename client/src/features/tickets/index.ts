// Day 4 – modules: the feature's public API. Other code imports from 'features/tickets', not from its inner files
export type {
  Ticket,
  TicketCategory,
  TicketFilters,
  TicketFormValues,
  TicketPriority,
  TicketSort,
  TicketStats,
  TicketStatus,
  TicketWithRelations,
} from './types'
export {
  countByStatus,
  getAgentName,
  isOverdue,
  makeTicketFilter,
  priorityRank,
  withStatus,
} from './utils/ticketUtils'
// Temporary: only the "Utils check" in App.tsx uses this. Step 11 removes it
export { sampleTickets } from './utils/sampleTickets'
