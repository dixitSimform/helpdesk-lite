// Day 4 – modules: the feature's public API. Other code imports from 'features/tickets', not from its inner files
export type {
  CreateTicketRequest,
  ReplaceTicketRequest,
  Ticket,
  TicketCategory,
  TicketChanges,
  TicketFilters,
  TicketFormValues,
  TicketPriority,
  TicketReplaceValues,
  TicketSort,
  TicketStats,
  TicketStatus,
  TicketView,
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
export { ticketsApi } from './api/ticketsApi'
export { toTicketView } from './api/mappers'
// Temporary: only the "Utils check" in App.tsx uses this. Step 11 removes it
export { sampleTickets } from './utils/sampleTickets'
