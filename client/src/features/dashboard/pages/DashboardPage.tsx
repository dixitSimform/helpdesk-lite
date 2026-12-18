import { useMemo } from 'react'
import { getErrorMessage } from '../../../api/errors'
import { PRIORITY_LABELS, STATUS_LABELS, TICKET_PRIORITIES, TICKET_STATUSES } from '../../../config/constants'
import { Card, ErrorState, PageHeader, Spinner } from '../../../shared/components'
import { useAuth } from '../../auth'
import { useTicketStats } from '../../tickets'
import { MyOpenTickets } from '../components/MyOpenTickets'
import { RecentlyViewed } from '../components/RecentlyViewed'
import { StatCard } from '../components/StatCard'
import styles from './DashboardPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function DashboardPage() {
  // Day 29 – Context consumer: the signed-in user comes from useAuth(), not from props
  const { state: auth } = useAuth()
  // Day 31 – useQuery: the numbers are cached under ticketKeys.stats(). Any ticket write invalidates that key, so this page is
  // up to date when the user comes back to it, without the page knowing anything about tickets being edited elsewhere
  const { data: stats, isPending, isError, error, refetch } = useTicketStats()

  // Hooks must run on every render, so the memo is declared BEFORE any conditional return, and handles "no data yet"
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

      <div className={styles.mine}>
        <Card title="Recently viewed">
          <RecentlyViewed />
        </Card>
      </div>

      {isPending && <Spinner label="Loading dashboard…" />}

      {isError && !stats && <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />}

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
