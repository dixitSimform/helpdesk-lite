import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router'
import { getErrorMessage, isAbortError, isApiError } from '../../../api/errors'
import { Button, ErrorState, PageHeader, Spinner } from '../../../shared/components'
import { RequireRole } from '../../auth'
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle'
import { formatDate, formatRelative } from '../../../shared/utils/format'
import { DeleteTicketButton } from '../components/DeleteTicketButton'
import { PriorityBadge } from '../components/PriorityBadge'
import { StatusBadge } from '../components/StatusBadge'
import { TicketNotFound } from '../components/TicketNotFound'
import { TicketQuickChange } from '../components/TicketQuickChange'
import type { TicketOutletContext } from '../hooks/useTicketOutlet'
import { ticketsApi } from '../api/ticketsApi'
import type { TicketView } from '../types'
import { parseTicketId } from '../utils/ticketUtils'
import styles from './TicketLayoutPage.module.css'

// Day 25 – async states: the same loading | error | success, plus "not-found" for a 404 (a missing ticket is not a failure)
type TicketState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found' }
  | { status: 'success'; data: TicketView }

// A finished request, tagged with the request it answered (see the comment where `state` is derived)
interface Settled {
  requestKey: string
  outcome: Exclude<TicketState, { status: 'loading' }>
}

// Day 19 – nested routes: this is a layout route. It draws the header and tabs once, <Outlet /> draws the matching child
export default function TicketLayoutPage() {
  // Day 19 – route params: useParams gives strings (or undefined). Day 22 – parsed to a number the API can use
  const { ticketId } = useParams()
  const id = parseTicketId(ticketId)

  const navigate = useNavigate()
  const location = useLocation()

  const [settled, setSettled] = useState<Settled | undefined>(undefined)
  const [reloadKey, setReloadKey] = useState(0)
  const requestKey = `${id}:${reloadKey}`

  useEffect(() => {
    // Day 22 – an invalid id (/tickets/abc) can never exist, so skip the request entirely
    if (id === undefined) return

    // Day 17 – cleanup: moving to another ticket or leaving the page cancels this request
    const controller = new AbortController()

    ticketsApi
      .get(id, controller.signal)
      .then((ticket) => setSettled({ requestKey, outcome: { status: 'success', data: ticket } }))
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        // Day 20 – the status code tells "this ticket doesn't exist" (404) apart from "something broke" (network, 500…)
        if (isApiError(err) && err.status === 404) {
          setSettled({ requestKey, outcome: { status: 'not-found' } })
          return
        }
        setSettled({ requestKey, outcome: { status: 'error', message: getErrorMessage(err) } })
      })

    return () => controller.abort()
  }, [id, requestKey])

  // Day 18 – common mistake: calling setState('loading') inside the effect costs an extra render, so "loading" is derived.
  // If the stored result answers an older request (another ticket, or before "Try again"), we are still waiting
  let state: TicketState
  if (id === undefined) state = { status: 'not-found' }
  else if (settled?.requestKey === requestKey) state = settled.outcome
  else state = { status: 'loading' }

  // Day 15 – the title is a side effect, so it lives in a hook with cleanup. It must run before any early return below
  useDocumentTitle(state.status === 'success' ? state.data.subject : undefined)

  if (state.status === 'loading') return <Spinner label="Loading ticket…" />
  if (state.status === 'not-found') return <TicketNotFound />
  if (state.status === 'error') {
    return <ErrorState message={state.message} onRetry={() => setReloadKey((key) => key + 1)} />
  }

  const ticket = state.data
  // Day 19 – the child routes receive the ticket through <Outlet context>, so they don't fetch it a second time.
  // `satisfies` checks the object has exactly the shape useTicketOutlet() promises
  // Day 19 – the child also gets a function, so it can send a result back up to the state that lives here
  function handleTicketChange(changed: TicketView) {
    setSettled({ requestKey, outcome: { status: 'success', data: changed } })
  }

  const outletContext = { ticket, onTicketChange: handleTicketChange } satisfies TicketOutletContext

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
      <TicketQuickChange ticket={ticket} onTicketChange={handleTicketChange} />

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
