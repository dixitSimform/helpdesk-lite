import { Link } from 'react-router'
import { ErrorState, Spinner } from '../../../shared/components'
import { pluralize } from '../../../shared/utils/format'
import { PriorityBadge, useTickets } from '../../tickets'
import styles from './MyOpenTickets.module.css'

interface MyOpenTicketsProps {
  // Day 29 – props from Context: the page reads the user with useAuth() and passes only the id, so this component stays
  // reusable (and does not re-render for unrelated auth changes such as the user's name)
  agentId: number
}

// How many tickets to preview; the "View all" link opens the full filtered list
const PREVIEW_SIZE = 5

// Day 10 – composition: one small card on the dashboard. Day 16 – it reuses the useTickets hook, so it gets the same
// loading | error | success states as the ticket list for free
export function MyOpenTickets({ agentId }: MyOpenTicketsProps) {
  const { state, reload } = useTickets({ agentId, status: 'open', pageSize: PREVIEW_SIZE })

  if (state.status === 'loading') return <Spinner label="Loading your tickets…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={reload} />

  const { items, total } = state.data
  if (total === 0) return <p className={styles.empty}>Nothing open is assigned to you. Nice work.</p>

  return (
    <>
      <p className={styles.summary}>
        <strong className={styles.count}>{total}</strong> open {total === 1 ? 'ticket' : 'tickets'} assigned to you
      </p>
      <ul className={styles.list}>
        {/* Day 13 – map + key: the ticket id is stable and unique */}
        {items.map((ticket) => (
          <li key={ticket.id} className={styles.item}>
            <Link to={`/tickets/${ticket.id}`}>{ticket.subject}</Link>
            <PriorityBadge priority={ticket.priority} />
          </li>
        ))}
      </ul>
      {/* Day 20 – the same filters as the Assigned to me checkbox, as a plain link: the URL carries them */}
      <Link to={`/tickets?agentId=${agentId}&status=open`}>
        View {total > items.length ? `all ${pluralize(total, 'ticket')}` : 'in the ticket list'}
      </Link>
    </>
  )
}
