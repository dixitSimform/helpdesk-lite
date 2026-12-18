import { Link } from 'react-router'
import { Badge } from '../../../shared/components'
import { formatRelative } from '../../../shared/utils/format'
import { useUiStore } from '../../../stores/uiStore'
import type { TicketView } from '../types'
import { PriorityBadge } from './PriorityBadge'
import { StatusBadge } from './StatusBadge'
import styles from './TicketCard.module.css'

interface TicketCardProps {
  ticket: TicketView
  // Day 28 – lifted state: the card does not remember whether it is selected. The page owns the selection and tells each
  // card (`selected`) and listens for clicks (`onToggle`). Both are optional: without `onToggle` there is no checkbox
  // (the customer page shows the same card with nothing to select)
  selected?: boolean
  onToggle?: (ticketId: number) => void
}

// Day 10 – composition: a card made of smaller pieces (Link, StatusBadge, PriorityBadge, Badge)
export function TicketCard({ ticket, selected = false, onToggle }: TicketCardProps) {
  // Day 31 – selector: `(state) => state.compactView` subscribes this card to ONE value. Toggling a dev flag or viewing a ticket
  // changes other parts of the store, and the selector makes React skip re-rendering every card for it. Day 29 – no prop
  // drilling and no provider: the card asks the store directly
  const compactView = useUiStore((state) => state.compactView)
  const cardClass = selected ? styles.cardSelected : styles.card

  return (
    <article className={compactView ? `${cardClass} ${styles.compact}` : cardClass}>
      <div className={styles.top}>
        {/* Day 13 – controlled checkbox: `checked` comes from the parent, the change goes back up through onToggle.
            Day 9 – accessibility: a real <label htmlFor>, visually hidden, names the checkbox for a screen reader */}
        {onToggle && (
          <>
            <input
              id={`select-ticket-${ticket.id}`}
              type="checkbox"
              className={styles.checkbox}
              checked={selected}
              onChange={() => onToggle(ticket.id)}
            />
            <label htmlFor={`select-ticket-${ticket.id}`} className={styles.visuallyHidden}>
              Select ticket: {ticket.subject}
            </label>
          </>
        )}
        {/* Day 20 – Link to a dynamic path: /tickets/12 opens the detail route */}
        <h2 className={styles.subject}>
          <Link to={`/tickets/${ticket.id}`}>{ticket.subject}</Link>
        </h2>
      </div>
      <div className={styles.badges}>
        <StatusBadge status={ticket.status} />
        <PriorityBadge priority={ticket.priority} />
        {/* Day 12 – conditional rendering with &&: the badge only exists for overdue tickets */}
        {ticket.isOverdue && <Badge tone="danger">Overdue</Badge>}
      </div>
      {/* Day 12 – conditional rendering: the compact view leaves the details line out */}
      {!compactView && (
        <p className={styles.meta}>
          {/* agentName and isOverdue were worked out once in toTicketView, so the card does no logic of its own */}
          <span>Agent: {ticket.agentName}</span>
          <span>Created {formatRelative(ticket.createdAt)}</span>
        </p>
      )}
    </article>
  )
}
