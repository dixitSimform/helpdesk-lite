import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import { commentsApi } from '../../comments/api/commentsApi'
import { ticketKeys } from '../api/ticketKeys'
import { ticketsApi } from '../api/ticketsApi'
import type { TicketFilters } from '../types'

// Day 31 – useQuery = a key (what is cached) + a function (how to get it). Everything the Step 13–19 hooks did by hand now
// comes from the library: the loading / error / success flags, cancelling (the `signal` it passes in), caching, the
// background refetch of stale data, and sharing one request between components that ask for the same key

// Day 16 – custom hook: the filtered, paged ticket list
export function useTicketsQuery(filters: TicketFilters) {
  return useQuery({
    // Day 17 – the infinite-loop trap of useTickets is gone: `filters` may be a NEW object on every render, because the key is
    // compared by its content (a hash), not by reference
    queryKey: ticketKeys.list(filters),
    queryFn: ({ signal }) => ticketsApi.list(filters, signal),
    // Day 30 – keepPreviousData: while page 2 loads, `data` is still page 1 (flagged by `isPlaceholderData`) instead of a spinner
    placeholderData: keepPreviousData,
  })
}

export function useTicketStats() {
  return useQuery({
    queryKey: ticketKeys.stats(),
    queryFn: ({ signal }) => ticketsApi.stats(signal),
  })
}

// `id` is undefined for a bad URL such as /tickets/abc. Day 31 – skipToken: "this query cannot run", so no request is sent for it
export function useTicketQuery(id: number | undefined) {
  return useQuery({
    queryKey: ticketKeys.detail(id ?? 0),
    queryFn: id === undefined ? skipToken : ({ signal }) => ticketsApi.get(id, signal),
  })
}

export function useTicketComments(ticketId: number) {
  return useQuery({
    queryKey: ticketKeys.comments(ticketId),
    queryFn: ({ signal }) => commentsApi.list(ticketId, signal),
  })
}
