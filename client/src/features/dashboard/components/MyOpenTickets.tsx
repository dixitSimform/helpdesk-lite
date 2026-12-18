import { Link } from 'react-router'
import { getErrorMessage } from '../../../api/errors'
import { ErrorState, Spinner } from '../../../shared/components'
import { pluralize } from '../../../shared/utils/format'
import { PriorityBadge, useTicketsQuery } from '../../tickets'
import styles from './MyOpenTickets.module.css'

interface MyOpenTicketsProps {
  // Day 29 – props from Context: the page reads the user with useAuth() and passes only the id, so this component stays
  // reusable (and does not re-render for unrelated auth changes such as the user's name)
  agentId: number
}

// How many tickets to preview; the "View all" link opens the full filtered list
const PREVIEW_SIZE = 5

// Day 10 – composition: one small card on the dashboard. Day 16 – it reuses the useTicketsQuery hook, so it gets the same caching and
// the same loading | error | success handling as the ticket list for free
export function MyOpenTickets({ agentId }: MyOpenTicketsProps) {
  // Day 17 – the filters object is a new one on every render, which would be an infinite-fetch trap in a hand-written effect. Here it is
  // harmless: the query key is compared by content
  const { data, error, isPending, refetch } = useTicketsQuery({ agentId, status: 'open', pageSize: PREVIEW_SIZE })

  if (isPending) return <Spinner label="Loading your tickets…" />
  if (!data) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />

  const { items, total } = data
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
