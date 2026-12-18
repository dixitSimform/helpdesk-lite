import { Link } from 'react-router'
import { isApiError } from '../../../api/errors'
import { useUiStore } from '../../../stores/uiStore'
import { StatusBadge, useTicketQuery } from '../../tickets'
import styles from './RecentlyViewed.module.css'

// Day 10 – composition: the card on the dashboard. Day 31 – the list of ids is client state (Zustand); what each id looks like is
// server state (TanStack Query). Each kind of state stays in the tool that suits it
export function RecentlyViewed() {
  // Day 31 – selector: this component re-renders when the list changes, not when compactView or a dev flag does
  const recentlyViewed = useUiStore((state) => state.recentlyViewed)

  if (recentlyViewed.length === 0) return <p className={styles.empty}>Tickets you open will appear here.</p>

  return (
    <ul className={styles.list}>
      {/* Day 13 – map + key: a ticket id appears at most once in the list, so it is a stable key */}
      {recentlyViewed.map((id) => (
        <RecentlyViewedItem key={id} ticketId={id} />
      ))}
    </ul>
  )
}

// One row per id. It is a component so that each row can call useTicketQuery (a hook cannot be called inside map)
function RecentlyViewedItem({ ticketId }: { ticketId: number }) {
  // Day 31 – the ticket was just opened, so this is usually answered from the cache with no request. Same key as the detail page
  const { data: ticket, error } = useTicketQuery(ticketId)

  // Day 20 – a 404 means the ticket was deleted since the user opened it
  if (isApiError(error) && error.status === 404) {
    return <li className={styles.item}>Ticket #{ticketId} no longer exists</li>
  }

  return (
    <li className={styles.item}>
      <Link to={`/tickets/${ticketId}`}>{ticket ? ticket.subject : `Ticket #${ticketId}`}</Link>
      {ticket && <StatusBadge status={ticket.status} />}
    </li>
  )
}
