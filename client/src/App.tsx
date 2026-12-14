import { env } from './config/env'
import { CATEGORY_LABELS, PAGE_SIZE, PRIORITY_LABELS, STATUS_LABELS, TICKET_CATEGORIES, TICKET_STATUSES } from './config/constants'
import {
  countByStatus,
  getAgentName,
  isOverdue,
  makeTicketFilter,
  priorityRank,
  sampleTickets,
  withStatus,
} from './features/tickets'
import { findById, groupBy, sortBy } from './shared/utils/array'
import { formatDate, formatRelative, pluralize } from './shared/utils/format'

// A fixed "now" (the day the seed data was made), so the overdue numbers don't change when you reload next week
const CHECK_NOW = new Date('2026-12-14T12:00:00.000Z')

// TEMPORARY – Step 8 only. Step 11 removes this component and sampleTickets.ts
function UtilsCheck() {
  const counts = countByStatus(sampleTickets)
  const overdue = sampleTickets.filter((ticket) => isOverdue(ticket, CHECK_NOW))
  const openAndHigh = sampleTickets.filter(makeTicketFilter({ status: 'open', priority: 'high' }))
  const invoiceSearch = sampleTickets.filter(makeTicketFilter({ q: ' INVOICE ' }))
  const byPriority = sortBy(sampleTickets, (ticket) => priorityRank(ticket.priority))
  const byCategory = groupBy(sampleTickets, (ticket) => ticket.category)
  const first = sampleTickets[0]
  const closedCopy = withStatus(first, 'closed')
  const ticket5 = findById(sampleTickets, 5)

  return (
    <section aria-labelledby="utils-check-title">
      <h2 id="utils-check-title">Utils check (temporary)</h2>
      <p>
        {pluralize(sampleTickets.length, 'sample ticket')}, "now" fixed at {formatDate(CHECK_NOW.toISOString())}. Page size constant: {PAGE_SIZE}.
      </p>

      <h3>countByStatus</h3>
      <ul>
        {TICKET_STATUSES.map((status) => (
          <li key={status}>
            {STATUS_LABELS[status]}: {counts[status]}
          </li>
        ))}
      </ul>

      <h3>isOverdue</h3>
      <p>
        {pluralize(overdue.length, 'overdue ticket')}: {overdue.map((ticket) => `#${ticket.id}`).join(', ')}
      </p>

      <h3>makeTicketFilter</h3>
      <p>Open + high: {openAndHigh.map((ticket) => `#${ticket.id}`).join(', ')}</p>
      <p>Search " INVOICE ": {invoiceSearch.map((ticket) => `#${ticket.id}`).join(', ')}</p>

      <h3>sortBy + priorityRank (most urgent first)</h3>
      <ol>
        {byPriority.map((ticket) => (
          <li key={ticket.id}>
            #{ticket.id} {PRIORITY_LABELS[ticket.priority]}
          </li>
        ))}
      </ol>

      <h3>groupBy category</h3>
      <ul>
        {TICKET_CATEGORIES.map((category) => (
          <li key={category}>
            {CATEGORY_LABELS[category]}: {byCategory[category]?.length ?? 0}
          </li>
        ))}
      </ul>

      <h3>getAgentName</h3>
      <ul>
        {sampleTickets.map((ticket) => (
          <li key={ticket.id}>
            #{ticket.id}: {getAgentName(ticket)}
          </li>
        ))}
      </ul>

      <h3>withStatus (copy, not mutate)</h3>
      <p>
        Original #{first.id}: {first.status} · copy: {closedCopy.status} · same object? {String(first === closedCopy)}
      </p>

      <h3>findById · formatDate · formatRelative</h3>
      <p>
        findById(5): {ticket5?.subject ?? 'not found'}
        <br />
        #{first.id} created {formatDate(first.createdAt)} ({formatRelative(first.createdAt, CHECK_NOW)}), due{' '}
        {first.dueDate ? `${formatDate(first.dueDate)} (${formatRelative(first.dueDate, CHECK_NOW)})` : 'never'}
      </p>
    </section>
  )
}

function App() {
  return (
    <main>
      <h1>HelpDesk Lite</h1>
      {/* Day 24 – environment configuration: the API URL comes from client/.env */}
      <p>API URL: {env.apiUrl}</p>
      <UtilsCheck />
    </main>
  )
}

export default App
