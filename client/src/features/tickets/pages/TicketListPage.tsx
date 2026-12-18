import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getErrorMessage } from '../../../api/errors'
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
import { useAuth } from '../../auth'
import { BulkActionsBar } from '../components/BulkActionsBar'
import { TicketCard } from '../components/TicketCard'
import { usePatchTicket } from '../hooks/ticketMutations'
import { useTicketsQuery } from '../hooks/ticketQueries'
import type { TicketFilters, TicketStatus, TicketView } from '../types'
import { MAX_SEARCH_LENGTH, parseTicketFilters, toSearchParams } from '../utils/ticketFilters'
import { countByStatus } from '../utils/ticketUtils'
import styles from './TicketListPage.module.css'

// Day 28 – one union for the bulk update: it is idle, running, or finished with a count of each outcome
type BulkState = { status: 'idle' } | { status: 'applying' } | { status: 'done'; updated: number; failed: number }

// Day 9 – components: a page is just a component that a route renders
export default function TicketListPage() {
  // Day 20 – query params: the URL is the single source of truth for the filters, so links, reloads and Back/Forward all work
  const [searchParams, setSearchParams] = useSearchParams()
  // Day 20 – programmatic navigation: the "New ticket" button sends the user to the form
  const navigate = useNavigate()

  // Day 15 – useMemo: parsing is cheap, but `searchParams` only changes when the URL does. Memoizing keeps the same
  // `filters` object between renders (e.g. while the user types in the search box) instead of building a new one each time
  const filters = useMemo(() => parseTicketFilters(searchParams), [searchParams])

  // Day 31 – useQuery: the page for these filters, cached under its own key. Going back to a page already seen shows it at once (and
  // refetches it when stale). Day 30 – `isPlaceholderData` is true while page 1 stays on screen as page 2 loads
  const { data: page, isPending, isError, isFetching, error, refetch } = useTicketsQuery(filters)
  // Day 31 – the PATCH mutation, shared with the quick change on the detail page (same optimistic update, same rollback)
  const patchTicket = usePatchTicket()

  // Day 29 – Context consumer: "who am I" for the "Assigned to me" filter comes from useAuth(), not from props
  const { state: auth } = useAuth()
  const myId = auth.status === 'signedIn' ? auth.user.id : undefined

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

  // Day 28 – lifted state: the selection lives HERE, in the lowest component that all of its readers share:
  // every TicketCard (is it ticked?), the BulkActionsBar (how many?) and Apply (which ones?). A card could not tell its
  // siblings or the bar. It holds ids, not tickets: a ticket object goes stale after a reload, an id stays true
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(() => new Set())
  const [bulkState, setBulkState] = useState<BulkState>({ status: 'idle' })

  // Day 18 – adjusting state while rendering: the ids belong to the page the user was looking at, so any change to the
  // URL (a filter, the search text, the page) clears the selection and the old result message. Comparing during render
  // makes React redraw at once, with no frame that shows ticked boxes on tickets that are no longer there
  const filtersKey = searchParams.toString()
  const [lastFiltersKey, setLastFiltersKey] = useState(filtersKey)
  if (lastFiltersKey !== filtersKey) {
    setLastFiltersKey(filtersKey)
    setSelectedIds(new Set())
    setBulkState({ status: 'idle' })
  }

  // Day 11 – updater function + Day 1 – immutability: build a NEW Set from the old one; a mutated Set would keep the same
  // reference and React would not re-render
  function toggleSelected(ticketId: number) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(ticketId)) next.delete(ticketId)
      else next.add(ticketId)
      return next
    })
    setBulkState({ status: 'idle' })
  }

  // Day 3 – Promise.allSettled: unlike Promise.all it never rejects, it waits for EVERY request and reports each outcome,
  // so one failed ticket does not hide the others. Day 24 – each ticket gets its own PATCH with only the status.
  // Day 30 – every ticket changes on screen at once (optimistic); one that fails is put back, and the list is refetched when the
  // last PATCH is done, so there is no manual reload here any more
  async function applyBulkStatus(status: TicketStatus) {
    setBulkState({ status: 'applying' })
    const results = await Promise.allSettled([...selectedIds].map((id) => patchTicket.mutateAsync({ id, changes: { status } })))
    const updated = results.filter((result) => result.status === 'fulfilled').length
    setBulkState({ status: 'done', updated, failed: results.length - updated })
    setSelectedIds(new Set())
  }

  // Day 12 – derived value: no useState needed, it follows from the filters
  const hasActiveFilters = Boolean(
    filters.status || filters.priority || filters.category || filters.agentId || filters.q || filters.sort,
  )

  return (
    <>
      <PageHeader
        title="Tickets"
        description="Search, filter and sort all tickets."
        actions={<Button onClick={() => navigate('/tickets/new')}>New ticket</Button>}
      />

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
        {/* Day 20 – query params: the checkbox is just a view of the URL: checked = "?agentId=<my id>" is there. Ticking it writes the URL,
            so the filter survives a reload and can be shared. Day 13 – controlled input */}
        <label className={styles.assignedToMe}>
          <input
            type="checkbox"
            checked={myId !== undefined && filters.agentId === myId}
            disabled={myId === undefined}
            onChange={(event) => updateFilters({ agentId: event.target.checked ? myId : undefined })}
          />
          Assigned to me
        </label>
        <div className={styles.clear}>
          <Button variant="ghost" disabled={!hasActiveFilters} onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      {/* Day 12 – conditional rendering: the bar exists only while something is selected (or while Apply is running) */}
      {(selectedIds.size > 0 || bulkState.status === 'applying') && (
        <BulkActionsBar
          selectedCount={selectedIds.size}
          isApplying={bulkState.status === 'applying'}
          onApply={(status) => void applyBulkStatus(status)}
          onClear={() => setSelectedIds(new Set())}
        />
      )}

      {bulkState.status === 'done' && (
        <p role="status" className={bulkState.failed > 0 ? styles.bulkFailed : styles.notice}>
          {bulkState.updated} updated, {bulkState.failed} failed
        </p>
      )}

      {/* Day 12 – conditional rendering: one branch is drawn. Day 30 – a spinner only while there is nothing to show; an error
          takes over only when there is no earlier copy of the page to keep showing */}
      {isPending && <Spinner label="Loading tickets…" />}

      {isError && !page && <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />}

      {page && (
        <>
          <TicketList
            page={page}
            isFetching={isFetching}
            hasActiveFilters={hasActiveFilters}
            selectedIds={selectedIds}
            onToggle={toggleSelected}
          />
          <Pagination
            page={filters.page ?? 1}
            total={page.total}
            pageSize={page.pageSize || PAGE_SIZE}
            onPageChange={(pageNumber) => updateFilters({ page: pageNumber })}
          />
        </>
      )}
    </>
  )
}

interface TicketListProps {
  page: Paginated<TicketView>
  // Day 30 – a refresh is running behind the list that is on screen
  isFetching: boolean
  hasActiveFilters: boolean
  // Day 28 – props down, events up: the list only passes the selection on to each card
  selectedIds: ReadonlySet<number>
  onToggle: (ticketId: number) => void
}

function TicketList({ page, isFetching, hasActiveFilters, selectedIds, onToggle }: TicketListProps) {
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
        {/* Day 30 – isFetching: the list stays on screen while it refreshes. The live region is always in the page, so screen readers
            announce the text when it appears */}
        <span role="status" className={styles.updating}>
          {isFetching ? 'Updating…' : ''}
        </span>
      </p>
      <ul className={styles.list}>
        {/* Day 13 – map + key: the id is stable and unique, so React can match each card to its ticket between renders */}
        {items.map((ticket) => (
          <li key={ticket.id}>
            <TicketCard ticket={ticket} selected={selectedIds.has(ticket.id)} onToggle={onToggle} />
          </li>
        ))}
      </ul>
    </>
  )
}
