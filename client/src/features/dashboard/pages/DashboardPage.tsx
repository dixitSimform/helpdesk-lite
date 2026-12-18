import { useEffect, useMemo, useState } from 'react'
import { getErrorMessage, isAbortError } from '../../../api/errors'
import { PRIORITY_LABELS, STATUS_LABELS, TICKET_PRIORITIES, TICKET_STATUSES } from '../../../config/constants'
import { Card, ErrorState, PageHeader, Spinner } from '../../../shared/components'
import type { AsyncState } from '../../../shared/types'
import { useAuth } from '../../auth'
import { ticketsApi } from '../../tickets'
import type { TicketStats } from '../../tickets'
import { MyOpenTickets } from '../components/MyOpenTickets'
import { StatCard } from '../components/StatCard'
import styles from './DashboardPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function DashboardPage() {
  // Day 29 – Context consumer: the signed-in user comes from useAuth(), not from props
  const { state: auth } = useAuth()
  // Day 25 – the same three async states as the ticket list: loading | error | success
  const [state, setState] = useState<AsyncState<TicketStats>>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)

  // Day 15, 17 – useEffect + cleanup: fetch after render, abort the request if the page is left
  useEffect(() => {
    const controller = new AbortController()

    ticketsApi
      .stats(controller.signal)
      .then((data) => setState({ status: 'success', data }))
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        setState({ status: 'error', message: getErrorMessage(err) })
      })

    return () => controller.abort()
  }, [reloadKey])

  // Hooks must run on every render, so the memo is declared BEFORE any conditional return, and handles "no data yet"
  const stats = state.status === 'success' ? state.data : undefined

  // Day 15 – useMemo: the card lists are rebuilt only when `stats` changes, not on every render
  // Day 13 – map: the constants decide the order, so a status with 0 tickets still shows a card
  const statusCards = useMemo(
    () => (stats ? TICKET_STATUSES.map((status) => ({ key: status, label: STATUS_LABELS[status], value: stats.byStatus[status] })) : []),
    [stats],
  )
  const priorityCards = useMemo(
    () =>
      stats
        ? TICKET_PRIORITIES.map((priority) => ({ key: priority, label: PRIORITY_LABELS[priority], value: stats.byPriority[priority] }))
        : [],
    [stats],
  )

  function retry() {
    setState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  // Day 12 – conditional rendering: `&&` guards `user`, which only exists once the auth state is narrowed to 'signedIn'
  const greeting = auth.status === 'signedIn' ? `Welcome, ${auth.user.name}` : 'Welcome'

  return (
    <>
      <PageHeader title="Dashboard" description={greeting} />

      {/* Day 29 – Context: this card depends on WHO is signed in, so the numbers change when another agent signs in.
          Day 12 – conditional rendering: the id only exists once the auth state is narrowed to 'signedIn' */}
      {auth.status === 'signedIn' && (
        <div className={styles.mine}>
          <Card title="My open tickets">
            <MyOpenTickets agentId={auth.user.id} />
          </Card>
        </div>
      )}

      {state.status === 'loading' && <Spinner label="Loading dashboard…" />}

      {state.status === 'error' && <ErrorState message={state.message} onRetry={retry} />}

      {stats && (
        <div className={styles.sections}>
          <Card title="Needs attention">
            <div className={styles.grid}>
              <StatCard label="Total tickets" value={stats.total} />
              <StatCard label="Overdue" value={stats.overdue} />
              <StatCard label="Unassigned" value={stats.unassigned} />
            </div>
          </Card>
          <Card title="By status">
            <div className={styles.grid}>
              {/* Day 13 – keys: the status string is unique within this list */}
              {statusCards.map((card) => (
                <StatCard key={card.key} label={card.label} value={card.value} />
              ))}
            </div>
          </Card>
          <Card title="By priority">
            <div className={styles.grid}>
              {priorityCards.map((card) => (
                <StatCard key={card.key} label={card.label} value={card.value} />
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  )
}
