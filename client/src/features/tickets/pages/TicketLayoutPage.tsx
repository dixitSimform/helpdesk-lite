import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { Button, ErrorState, PageHeader, Spinner } from '../../../shared/components'
import { RequireRole } from '../../auth'
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle'
import { formatDate, formatRelative } from '../../../shared/utils/format'
import { useUiStore } from '../../../stores/uiStore'
import { DeleteTicketButton } from '../components/DeleteTicketButton'
import { PriorityBadge } from '../components/PriorityBadge'
import { StatusBadge } from '../components/StatusBadge'
import { TicketNotFound } from '../components/TicketNotFound'
import { TicketQuickChange } from '../components/TicketQuickChange'
import { useTicketQuery } from '../hooks/ticketQueries'
import type { TicketOutletContext } from '../hooks/useTicketOutlet'
import { parseTicketId } from '../utils/ticketUtils'
import styles from './TicketLayoutPage.module.css'

// Day 19 – nested routes: this is a layout route. It draws the header and tabs once, <Outlet /> draws the matching child
export default function TicketLayoutPage() {
  // Day 19 – route params: useParams gives strings (or undefined). Day 22 – parsed to a number the API can use
  const { ticketId } = useParams()
  const id = parseTicketId(ticketId)

  const navigate = useNavigate()
  const location = useLocation()

  // Day 31 – the ticket is cached server state. Every screen that asks for detail(id) shares one copy: the edit form, the quick
  // change and a mutation all update it in the cache, and this page re-renders by itself. An invalid id (/tickets/abc) can never
  // exist, so the hook sends no request for it
  const query = useTicketQuery(id)

  // Day 15 – the title is a side effect, so it lives in a hook with cleanup. It must run before any early return below
  useDocumentTitle(query.data?.subject)

  // Day 31 – selector: the action function never changes, so this component does not re-render when the list itself changes
  const addRecentlyViewed = useUiStore((state) => state.addRecentlyViewed)
  // Day 17 – effect: opening a ticket is a side effect (it writes to the store, which writes to localStorage), so it does not
  // belong in render. It waits for the ticket to load, so an id that does not exist (404) is never remembered
  const loadedId = query.data?.id
  useEffect(() => {
    if (loadedId !== undefined) addRecentlyViewed(loadedId)
  }, [loadedId, addRecentlyViewed])

  // Day 20 – the status code tells "this ticket doesn't exist" (404) apart from "something broke" (network, 500…).
  // Day 31 – a 404 is not retried (see queryClient.ts), so "not found" appears at once
  if (id === undefined || (query.isError && isApiError(query.error) && query.error.status === 404)) return <TicketNotFound />
  if (query.isPending) return <Spinner label="Loading ticket…" />
  // Day 30 – a failed background refresh keeps the ticket we already have on screen; the error takes over only when there is none
  if (query.data === undefined) return <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />

  const ticket = query.data
  // Day 19 – the child routes receive the ticket through <Outlet context>, so they don't fetch it a second time.
  // `satisfies` checks the object has exactly the shape useTicketOutlet() promises
  const outletContext = { ticket } satisfies TicketOutletContext

  // Day 20 – navigate(-1) is the browser's Back button. A page opened directly (new tab) has nothing to go back to,
  // and React Router marks that first entry with the key "default", so go to the list instead
  function goBack() {
    if (location.key === 'default') navigate('/tickets')
    else navigate(-1)
  }

  return (
    <>
      <PageHeader
        title={ticket.subject}
        actions={
          <Button variant="secondary" onClick={goBack}>
            Back
          </Button>
        }
      />

      <div className={styles.badges}>
        <StatusBadge status={ticket.status} />
        <PriorityBadge priority={ticket.priority} />
      </div>

      <dl className={styles.meta}>
        <div>
          <dt>Customer</dt>
          {/* Day 19 – Link to a dynamic path: /customers/:customerId */}
          <dd>
            <Link to={`/customers/${ticket.customer.id}`}>{ticket.customer.name}</Link>
          </dd>
        </div>
        <div>
          <dt>Agent</dt>
          <dd>{ticket.agentName}</dd>
        </div>
        <div>
          <dt>Due</dt>
          <dd>{ticket.dueDate ? formatDate(ticket.dueDate) : 'No due date'}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>{formatDate(ticket.createdAt)}</dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>{formatRelative(ticket.updatedAt)}</dd>
        </div>
      </dl>

      {/* Day 24 – quick change: PATCH from the header, without opening the Edit form */}
      <TicketQuickChange ticket={ticket} />

      {/* Day 12 – conditional rendering by role: only an admin sees Delete. This is tidiness, not security:
          the server answers 403 to anyone else (Day 22) */}
      <RequireRole role="admin">
        <DeleteTicketButton ticketId={ticket.id} />
      </RequireRole>

      <nav aria-label="Ticket sections" className={styles.tabs}>
        {/* Day 20 – `end`: without it the Overview tab (/tickets/5) would also be "active" on /tickets/5/edit */}
        <NavLink to={`/tickets/${ticket.id}`} end className={({ isActive }) => (isActive ? styles.tabActive : styles.tab)}>
          Overview
        </NavLink>
        <NavLink to={`/tickets/${ticket.id}/edit`} className={({ isActive }) => (isActive ? styles.tabActive : styles.tab)}>
          Edit
        </NavLink>
      </nav>
      <Outlet context={outletContext} />
    </>
  )
}
