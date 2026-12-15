import { Link } from 'react-router'
import { Badge } from '../../../shared/components'
import { formatRelative } from '../../../shared/utils/format'
import type { TicketView } from '../types'
import { PriorityBadge } from './PriorityBadge'
import { StatusBadge } from './StatusBadge'
import styles from './TicketCard.module.css'

interface TicketCardProps {
  ticket: TicketView
}

// Day 10 – composition: a card made of smaller pieces (Link, StatusBadge, PriorityBadge, Badge)
export function TicketCard({ ticket }: TicketCardProps) {
  return (
    <article className={styles.card}>
      {/* Day 20 – Link to a dynamic path: /tickets/12 opens the detail route */}
      <h2 className={styles.subject}>
        <Link to={`/tickets/${ticket.id}`}>{ticket.subject}</Link>
      </h2>
      <div className={styles.badges}>
        <StatusBadge status={ticket.status} />
        <PriorityBadge priority={ticket.priority} />
        {/* Day 12 – conditional rendering with &&: the badge only exists for overdue tickets */}
        {ticket.isOverdue && <Badge tone="danger">Overdue</Badge>}
      </div>
      <p className={styles.meta}>
        {/* agentName and isOverdue were worked out once in toTicketView, so the card does no logic of its own */}
        <span>Agent: {ticket.agentName}</span>
        <span>Created {formatRelative(ticket.createdAt)}</span>
      </p>
    </article>
  )
}
