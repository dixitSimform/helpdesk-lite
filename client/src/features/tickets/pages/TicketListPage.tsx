import { useEffect, useState } from 'react'
import { getErrorMessage, isAbortError } from '../../../api/errors'
import type { Paginated } from '../../../api/types'
import { EmptyState, ErrorState, PageHeader, Spinner } from '../../../shared/components'
import type { AsyncState } from '../../../shared/types'
import { pluralize } from '../../../shared/utils/format'
import { ticketsApi } from '../api/ticketsApi'
import { TicketCard } from '../components/TicketCard'
import type { TicketView } from '../types'
import { countByStatus } from '../utils/ticketUtils'
import styles from './TicketListPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function TicketListPage() {
  // Day 11, 25 – state: one discriminated union holds loading | error | success. Step 14 moves this into a hook
  const [state, setState] = useState<AsyncState<Paginated<TicketView>>>({ status: 'loading' })
  // Day 15 – effect dependency: changing this number re-runs the effect, which is how "Try again" refetches
  const [reloadKey, setReloadKey] = useState(0)

  // Day 15 – useEffect: fetching is a side effect, so it runs after render, not during it
  useEffect(() => {
    // Day 17 – cleanup: the controller lets us cancel the request if the page goes away mid-flight
    const controller = new AbortController()

    ticketsApi
      .list({ page: 1 }, controller.signal)
      .then((data) => setState({ status: 'success', data }))
      .catch((err: unknown) => {
        // Day 17 – an aborted request is not an error to show (and the component may be gone)
        if (isAbortError(err)) return
        setState({ status: 'error', message: getErrorMessage(err) })
      })

    return () => controller.abort()
  }, [reloadKey])

  function retry() {
    // Back to the spinner first, then trigger the effect again
    setState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  return (
    <>
      <PageHeader title="Tickets" description="Page 1 of all tickets." />

      {/* Day 12 – conditional rendering: exactly one branch of the union is drawn. TypeScript narrows `state` in each */}
      {state.status === 'loading' && <Spinner label="Loading tickets…" />}

      {state.status === 'error' && <ErrorState message={state.message} onRetry={retry} />}

      {state.status === 'success' && <TicketList page={state.data} />}
    </>
  )
}

interface TicketListProps {
  page: Paginated<TicketView>
}

function TicketList({ page }: TicketListProps) {
  const { items, total } = page

  if (items.length === 0) {
    return <EmptyState title="No tickets found" description="There are no tickets to show yet." />
  }

  // Day 12 – derived values: worked out during render from `items`. They can never go out of date, and need no useState
  // Day 2 – reduce (inside countByStatus): one pass over the tickets gives every status count
  const openCount = countByStatus(items).open
  const overdueCount = items.filter((ticket) => ticket.isOverdue).length

  return (
    <>
      <p className={styles.summary}>
        Showing {items.length} of {pluralize(total, 'ticket')} · {openCount} open · {overdueCount} overdue on this page
      </p>
      <ul className={styles.list}>
        {/* Day 13 – map + key: the id is stable and unique, so React can match each card to its ticket between renders */}
        {items.map((ticket) => (
          <li key={ticket.id}>
            <TicketCard ticket={ticket} />
          </li>
        ))}
      </ul>
    </>
  )
}
