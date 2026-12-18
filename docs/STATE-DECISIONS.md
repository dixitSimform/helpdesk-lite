# HelpDesk Lite — state decisions

**Started in Step 24 (Days 30–31).** Step 25 adds the full decision table, Context vs Zustand, Redux awareness and the "Choosing" flowchart. This first part is about one decision: how to keep **server state** (a copy of what the API owns).

---

## Hand-made cache vs TanStack Query

The same problem was solved twice on purpose. **Customers and agents** use the hand-made cache of Step 23 (`api/queryCache.ts` + `shared/hooks/useCachedQuery.ts`). **Tickets** (list, stats, detail, comments) use TanStack Query (Step 24). Both are in the code today, so the two can be compared line by line.

### What each one handles

| Concern | Hand-made cache (Step 23) | TanStack Query (Step 24) |
|---|---|---|
| **Where the cache lives** | A module-level `Map<string, { data, fetchedAt }>` in `queryCache.ts` | A `QueryCache` inside the `QueryClient` made in `app/queryClient.ts`, put in Context by `QueryClientProvider` |
| **Keys** | Plain strings: `'agents'`, `'customers'` | Arrays built by a factory: `ticketKeys.list(filters)` → `['tickets', 'list', { page: 2 }]`. Objects in a key are compared by content |
| **Telling React it changed** | We wrote `subscribe` and read it with `useSyncExternalStore` | Built in: a component that calls `useQuery` re-renders when its entry changes |
| **Stale data** | `fetchedAt` + `staleTime` per call: `Date.now() - fetchedAt > staleTime` | `staleTime` (30 s default in `queryClient.ts`) and a *fresh / stale* state per entry, shown in the Devtools |
| **Refetch on window focus** | A `focus` listener we add and remove (Day 17) | On by default |
| **Loading flags** | `isLoading` (nothing to show) and `isFetching` (a request is running) | `isPending` (nothing to show) and `isFetching`: the same two ideas |
| **Cancelling** | An `AbortController` in each hook | The `signal` is passed to the query function, and the library aborts a request nobody is waiting for any more |
| **Two components, one key** | Share the cached value. Two requests can still start at once (we count them in `fetchCounts`) | One request is shared; both get the answer |
| **Retries** | None | `retry` in `queryClient.ts`: not for a 4xx, once for anything else |
| **Invalidation** | `invalidate(prefix)` matches keys that *start with* a string | `invalidateQueries({ queryKey })` matches by *array prefix*: `lists()` marks every filter combination stale |
| **Mutations** | We call the API and then `invalidate('customers')` ourselves | `useMutation`: tracks `isPending` / `variables` / `error`, with `onMutate` / `onError` / `onSuccess` / `onSettled` |
| **Optimistic update** | Written by hand in a component (Step 23) | Same idea, in `usePatchTicket`; the snapshot travels from `onMutate` to `onError` as `context` |
| **Keeping the previous page** | Not handled | `placeholderData: keepPreviousData` |
| **Removing unused data** | Never: an entry stays until logout | Garbage collection: an entry with no component using it is dropped after 5 minutes (`gcTime`) |
| **Logout** | `queryCache.clear()` | `queryClient.clear()`. Both are called in `AuthContext.tsx` |
| **Debugging** | `console.log` | The Devtools panel (dev only) |
| **Size** | About 200 lines (`queryCache.ts` + `useCachedQuery.ts`) we must read and maintain | A dependency we don't maintain (and add to the bundle) |

### Examples from this app

**A list under many keys.** `TicketListPage` calls `useTicketsQuery(filters)`. Each filter and page has its own entry. Page 1 → 2 → 1 shows page 1 from the cache. The hand-made cache could do this too, but we would have to build the key string ourselves and write the `keepPreviousData` behaviour.

**One write, three screens.** Editing a ticket (`useReplaceTicket`) writes the PUT answer into `detail(id)` and invalidates `lists()` and `stats()`. The header, the list and the dashboard all update, and none of them knows an edit happened. With the hand-made cache, every writer must remember every key that depends on it (`AddCustomerForm` calls `invalidate('customers')` by hand).

**Optimistic status.** `usePatchTicket` writes the new status into the detail entry *and* into every cached list that shows the ticket, sends the PATCH, and on failure puts back the old status of that one ticket. The quick change and the bulk change share it. Which writes may be optimistic is explained in the comment block above `usePatchTicket`.

**Cancelled requests are free.** `useTickets` needed an `AbortController`, a `requestKey` and a `settled` state to stop an old answer from overwriting a new one. `useTicketsQuery` is one `useQuery` call.

### Why customers and agents were not moved

Two reasons. First, the comparison is the point of Steps 23–24: both are visible side by side. Second, they work. In a real app the hand-made cache would be deleted: keeping two caches means two invalidation habits, and `useTicketFormOptions` has to combine data that comes from the hand-made cache with tickets that live in the other one.

### What the hand-made version teaches

A cache is a `Map` plus a timestamp. "Stale" means "old enough to refetch", not "wrong". A write must tell the cache which entries it made out of date. The cache must be cleared when the user changes. Reading TanStack Query's options (`staleTime`, `invalidateQueries`, `onMutate`, `clear`) is easier after having written the small version.

### Decision

| Server data | Tool | Why |
|---|---|---|
| Tickets, stats, comments | **TanStack Query** | Many keys (filters × pages), several screens depend on one write, optimistic update with rollback, retry rules |
| Agents, customers | Hand-made cache (kept for the comparison) | One key each, one writer (`AddCustomerForm`), no optimistic update. This is the size at which a hand-made cache is still manageable |
| The current user (`/auth/me`) | `AuthContext` (`useState`) | It is *who is signed in*, not a list to refresh. It changes on sign-in, sign-out and a 401 only |

### Checks that rely on this

- On logout and on a 401, **both** caches are cleared (`AuthContext.tsx`), so the next user never sees the previous user's data.
- A 401 or a 404 is not retried (`queryClient.ts`): asking again returns the same answer, and a 401 has already signed the user out.
- After a delete, the ticket's detail and comments are *removed*, not invalidated: a refetch would answer 404.
