import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import type { Paginated } from '../../../api/types'
import {
  CATEGORY_LABELS,
  PAGE_SIZE,
  PRIORITY_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_SORTS,
  TICKET_STATUSES,
} from '../../../config/constants'
import {
  Button,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  Pagination,
  Select,
  Spinner,
} from '../../../shared/components'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { pluralize } from '../../../shared/utils/format'
import { TicketCard } from '../components/TicketCard'
import { useTickets } from '../hooks/useTickets'
import type { TicketFilters, TicketView } from '../types'
import { MAX_SEARCH_LENGTH, parseTicketFilters, toSearchParams } from '../utils/ticketFilters'
import { countByStatus, readNotice } from '../utils/ticketUtils'
import styles from './TicketListPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function TicketListPage() {
  // Day 20 – query params: the URL is the single source of truth for the filters, so links, reloads and Back/Forward all work
  const [searchParams, setSearchParams] = useSearchParams()
  // Day 20 – programmatic navigation: the "New ticket" button sends the user to the form
  const navigate = useNavigate()
  const location = useLocation()

  // Day 20 – router state: a one-time message from another page ("Ticket deleted"). useState keeps it while this page is
  // open; the effect below wipes it from the history entry so a reload doesn't show it again
  const [notice] = useState(() => readNotice(location.state))
  useEffect(() => {
    if (readNotice(location.state) !== undefined) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
    }
  }, [location.state, location.pathname, location.search, navigate])

  // Day 15 – useMemo: parsing is cheap, but `searchParams` only changes when the URL does. Memoizing keeps the same
  // `filters` object between renders (e.g. while the user types in the search box) instead of building a new one each time
  const filters = useMemo(() => parseTicketFilters(searchParams), [searchParams])

  // Day 16 – custom hook: all the fetching, cancelling and reloading lives in useTickets
  const { state, reload } = useTickets(filters)

  // Day 13 – controlled input: what the user has typed. It is local state because it changes on every keystroke,
  // while the URL (and the API request) should only change once typing stops
  const [searchText, setSearchText] = useState(filters.q ?? '')
  const debouncedSearch = useDebounce(searchText)
  // Remembers the last `q` this page wrote to the URL, so we can tell our own change from Back/Forward
  const lastWrittenQ = useRef(filters.q ?? '')

  // Day 22 – query params on the API: every filter change builds a new URL; the request follows from it
  // Changing any filter except the page sends the user back to page 1
  function updateFilters(changes: Partial<TicketFilters>) {
    setSearchParams(toSearchParams({ ...filters, page: undefined, ...changes }))
  }

  // Day 17 – effect: when the debounced text settles on a new value, write it to the URL and go back to page 1
  useEffect(() => {
    // `debouncedSearch !== searchText` means the user is still typing (or just cleared the box): wait for the timer
    if (debouncedSearch !== searchText) return
    const trimmed = debouncedSearch.trim()
    if (trimmed === (filters.q ?? '')) return
    lastWrittenQ.current = trimmed
    setSearchParams(toSearchParams({ ...filters, q: trimmed, page: undefined }))
  }, [debouncedSearch, searchText, filters, setSearchParams])

  // Day 18 – common mistake: copying URL → state only when the URL really changed from outside (Back/Forward, a pasted link).
  // Without the ref check this would overwrite what the user is typing with an older value
  useEffect(() => {
    const urlQ = filters.q ?? ''
    if (urlQ === lastWrittenQ.current) return
    lastWrittenQ.current = urlQ
    setSearchText(urlQ)
  }, [filters.q])

  // Day 16 – useCallback: a stable function for the button. It is recreated only when setSearchParams changes
  const clearFilters = useCallback(() => {
    setSearchText('')
    lastWrittenQ.current = ''
    setSearchParams(new URLSearchParams())
  }, [setSearchParams])

  // Day 12 – derived value: no useState needed, it follows from the filters
  const hasActiveFilters = Boolean(filters.status || filters.priority || filters.category || filters.q || filters.sort)

  return (
    <>
      <PageHeader
        title="Tickets"
        description="Search, filter and sort all tickets."
        actions={<Button onClick={() => navigate('/tickets/new')}>New ticket</Button>}
      />

      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}

      <div className={styles.filters}>
        <Field label="Search" htmlFor="ticket-search">
          <input
            id="ticket-search"
            type="search"
            className={styles.input}
            value={searchText}
            maxLength={MAX_SEARCH_LENGTH}
            placeholder="Subject or description"
            onChange={(event) => setSearchText(event.target.value)}
          />
        </Field>
        <Field label="Status" htmlFor="ticket-status">
          <Select
            id="ticket-status"
            value={filters.status}
            options={TICKET_STATUSES}
            labels={STATUS_LABELS}
            emptyLabel="All statuses"
            onChange={(status) => updateFilters({ status })}
          />
        </Field>
        <Field label="Priority" htmlFor="ticket-priority">
          <Select
            id="ticket-priority"
            value={filters.priority}
            options={TICKET_PRIORITIES}
            labels={PRIORITY_LABELS}
            emptyLabel="All priorities"
            onChange={(priority) => updateFilters({ priority })}
          />
        </Field>
        <Field label="Category" htmlFor="ticket-category">
          <Select
            id="ticket-category"
            value={filters.category}
            options={TICKET_CATEGORIES}
            labels={CATEGORY_LABELS}
            emptyLabel="All categories"
            onChange={(category) => updateFilters({ category })}
          />
        </Field>
        <Field label="Sort by" htmlFor="ticket-sort">
          <Select
            id="ticket-sort"
            value={filters.sort ?? 'newest'}
            options={TICKET_SORTS}
            labels={SORT_LABELS}
            onChange={(sort) => updateFilters({ sort })}
          />
        </Field>
        <div className={styles.clear}>
          <Button variant="ghost" disabled={!hasActiveFilters} onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      {/* Day 12 – conditional rendering: exactly one branch of the union is drawn. TypeScript narrows `state` in each */}
      {state.status === 'loading' && <Spinner label="Loading tickets…" />}

      {state.status === 'error' && <ErrorState message={state.message} onRetry={reload} />}

      {state.status === 'success' && (
        <>
          <TicketList page={state.data} hasActiveFilters={hasActiveFilters} />
          <Pagination
            page={filters.page ?? 1}
            total={state.data.total}
            pageSize={state.data.pageSize || PAGE_SIZE}
            onPageChange={(page) => updateFilters({ page })}
          />
        </>
      )}
    </>
  )
}

interface TicketListProps {
  page: Paginated<TicketView>
  hasActiveFilters: boolean
}

function TicketList({ page, hasActiveFilters }: TicketListProps) {
  const { items, total } = page

  if (items.length === 0) {
    return (
      <EmptyState
        title="No tickets found"
        description={hasActiveFilters ? 'No tickets match these filters. Try clearing some.' : 'There are no tickets to show yet.'}
      />
    )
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
