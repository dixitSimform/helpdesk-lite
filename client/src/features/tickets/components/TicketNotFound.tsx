import { Link } from 'react-router'
import { EmptyState } from '../../../shared/components'

// Day 20 – 404 inside a page: the route matched (/tickets/:ticketId) but there is no such ticket
export function TicketNotFound() {
  return (
    <EmptyState
      title="Ticket not found"
      description="This ticket doesn't exist, or the address is wrong."
      action={<Link to="/tickets">Back to all tickets</Link>}
    />
  )
}
