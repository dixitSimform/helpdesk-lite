import type { TicketFilters } from '../types'

// Day 31 – query-key factory: every key of the tickets feature is built HERE, so a typo can't make a query and its
// invalidation disagree. The keys are nested, from general to specific, and invalidating a key also invalidates everything that
// starts with it (prefix matching):
//   ['tickets']                          ← all
//   ['tickets', 'list']                  ← lists()   every filter combination
//   ['tickets', 'list', { page: 2 }]     ← list(filters)
//   ['tickets', 'detail']                ← details()
//   ['tickets', 'detail', 5]             ← detail(5)
//   ['tickets', 'comments', 5]           ← comments(5)   NOT under detail: saving a ticket must not refetch its comments
//   ['tickets', 'stats']                 ← stats()
// `as const` keeps each key a tuple of literals instead of a loose string[]
export const ticketKeys = {
  all: ['tickets'] as const,
  lists: () => [...ticketKeys.all, 'list'] as const,
  // Day 31 – an object inside a key is fine: TanStack hashes it with sorted keys, so { page: 1, q: 'a' } equals { q: 'a', page: 1 }
  list: (filters: TicketFilters) => [...ticketKeys.lists(), filters] as const,
  details: () => [...ticketKeys.all, 'detail'] as const,
  detail: (id: number) => [...ticketKeys.details(), id] as const,
  comments: (id: number) => [...ticketKeys.all, 'comments', id] as const,
  stats: () => [...ticketKeys.all, 'stats'] as const,
}
