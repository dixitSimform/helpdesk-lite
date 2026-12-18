import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { Paginated } from '../../../api/types'
import { commentsApi } from '../../comments/api/commentsApi'
import type { CreateCommentRequest } from '../../comments/types'
import { ticketKeys } from '../api/ticketKeys'
import { ticketsApi } from '../api/ticketsApi'
import type { TicketChanges, TicketFormValues, TicketReplaceValues, TicketStatus, TicketView } from '../types'
import { withStatus } from '../utils/ticketUtils'

// Day 31 – useMutation: for writes (POST / PUT / PATCH / DELETE). Unlike a query it never runs by itself: the component calls
// mutate() / mutateAsync(). Each hook below says which cached queries the write makes out of date, so every screen that shows
// them (list, detail, dashboard) updates, and no component has to know about the others

// The lists (every filter and page) and the dashboard numbers depend on every ticket, so almost every write marks them stale
function invalidateListsAndStats(queryClient: QueryClient): void {
  // Day 30 – invalidate = "mark stale". A mounted query refetches now; an unmounted one refetches the next time it is used.
  // Not returned (not awaited): the mutation is finished when the server said so, not when the lists have been redrawn
  void queryClient.invalidateQueries({ queryKey: ticketKeys.lists() })
  void queryClient.invalidateQueries({ queryKey: ticketKeys.stats() })
}

export function useCreateTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: TicketFormValues) => ticketsApi.create(values),
    onSuccess: (ticket) => {
      // Day 30 – the server's answer is the whole new ticket, so it is put straight into the cache: the page we navigate to
      // shows it at once, with no request. The lists and the dashboard don't know about it yet, so they are invalidated
      queryClient.setQueryData(ticketKeys.detail(ticket.id), ticket)
      invalidateListsAndStats(queryClient)
    },
  })
}

interface ReplaceVariables {
  id: number
  values: TicketReplaceValues
}

export function useReplaceTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: ReplaceVariables) => ticketsApi.replace(id, values),
    onSuccess: (ticket) => {
      // The PUT answers with the saved ticket, so detail(id) is REPLACED with it (fresher than a refetch, and free). What the
      // server's answer can't fix is every other query that merely CONTAINS this ticket: the lists (its place, its subject
      // may have changed) and the stats (its priority or agent). Those are invalidated
      queryClient.setQueryData(ticketKeys.detail(ticket.id), ticket)
      invalidateListsAndStats(queryClient)
    },
  })
}

interface PatchVariables {
  id: number
  changes: TicketChanges
}

interface PatchContext {
  // The status the ticket had before the optimistic write; undefined = nothing was changed optimistically
  previousStatus: TicketStatus | undefined
}

// All PATCHes share this key, so isMutating() can count the ones still running
const PATCH_KEY = ['tickets', 'patch']

// A ticket as the caches hold it: in its detail query, or as one item of any cached list
function findCachedTicket(queryClient: QueryClient, id: number): TicketView | undefined {
  const detail = queryClient.getQueryData<TicketView>(ticketKeys.detail(id))
  if (detail) return detail
  // Day 30 – getQueriesData: every cached list at once, as [key, data] pairs
  for (const [, page] of queryClient.getQueriesData<Paginated<TicketView>>({ queryKey: ticketKeys.lists() })) {
    const found = page?.items.find((item) => item.id === id)
    if (found) return found
  }
  return undefined
}

// Day 30 – optimistic write: puts a status on this ticket in the detail cache AND in every cached list that shows it
function writeStatus(queryClient: QueryClient, id: number, status: TicketStatus): void {
  // An updater that returns `undefined` leaves the entry alone (the ticket isn't cached there)
  queryClient.setQueryData<TicketView>(ticketKeys.detail(id), (old) => old && withStatus(old, status))
  queryClient.setQueriesData<Paginated<TicketView>>({ queryKey: ticketKeys.lists() }, (old) =>
    // Day 1 – immutability: a new page object and a new items array; the cached ones are never mutated
    old && { ...old, items: old.items.map((item) => (item.id === id ? withStatus(item, status) : item)) },
  )
}

// Day 30 – OPTIMISTIC UPDATE (Step 23's, now in the hook, so the quick change and the bulk change share it): onMutate shows the
// new status at once, onError puts the old one back, onSettled makes the caches match the server.
//
// When an optimistic update is appropriate:
//   • the action almost always succeeds (a status change by someone allowed to make it),
//   • the result is easy to predict on the client (only `status` changes),
//   • undoing it is cheap and harmless (put the old status back).
// When it is NOT:
//   • the server decides the outcome (validation, uniqueness, a created ticket's id),
//   • the result depends on data the client doesn't have (a new id, a server-set date),
//   • a wrong guess is costly or hard to undo (a payment, a delete, an email sent).
// So only a change of `status` is optimistic. A change of agent (the agent's name comes from another list) waits for the server.
// The component that calls mutate() decides how a failure is shown: a toast for one ticket, a count for the bulk change
export function usePatchTicket() {
  const queryClient = useQueryClient()
  return useMutation<TicketView, Error, PatchVariables, PatchContext>({
    mutationKey: PATCH_KEY,
    mutationFn: ({ id, changes }) => ticketsApi.patch(id, changes),

    onMutate: async ({ id, changes }) => {
      if (changes.status === undefined) return { previousStatus: undefined }
      // A list or detail request that is already running would bring back the OLD status and overwrite our guess: cancel them
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ticketKeys.lists() }),
        queryClient.cancelQueries({ queryKey: ticketKeys.detail(id) }),
      ])
      // The snapshot to roll back to. It is returned, and arrives in onError as `context`
      const previousStatus = findCachedTicket(queryClient, id)?.status
      writeStatus(queryClient, id, changes.status)
      return { previousStatus }
    },

    onError: (_error, { id }, context) => {
      // Day 30 – rollback: the guess was wrong, so the ticket gets the status it had. Only THIS ticket is reverted, so in a bulk
      // change the tickets that did succeed keep their new status
      if (context?.previousStatus) writeStatus(queryClient, id, context.previousStatus)
    },

    onSuccess: (ticket) => {
      // The PATCH answers with the saved ticket: it replaces the guess (new `updatedAt`, and the agent after an agent change)
      queryClient.setQueryData(ticketKeys.detail(ticket.id), ticket)
    },

    // Day 30 – onSettled runs after success AND failure: either way the server is the source of truth. In a bulk change many
    // PATCHes run at once; refetching after each would let an early answer ("ticket 7 is still open") overwrite the optimistic
    // status of one that hasn't finished. isMutating() counts this one too, so `=== 1` means "I am the last"
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: PATCH_KEY }) === 1) invalidateListsAndStats(queryClient)
    },
  })
}

export function useDeleteTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => ticketsApi.remove(id),
    onSuccess: (_data, id) => {
      // Day 30 – the ticket is gone, so its cached copies are not "stale", they are wrong: removed, not invalidated (an
      // invalidated detail would refetch and get a 404)
      queryClient.removeQueries({ queryKey: ticketKeys.detail(id) })
      queryClient.removeQueries({ queryKey: ticketKeys.comments(id) })
      invalidateListsAndStats(queryClient)
    },
  })
}

export function useAddComment(ticketId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: CreateCommentRequest) => commentsApi.create(ticketId, values),
    // Day 30 – only this ticket's comments changed, so only that key is invalidated. It IS returned: the mutation stays "pending"
    // until the comments are refetched, so the form doesn't clear itself before the new comment is on screen
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ticketKeys.comments(ticketId) }),
  })
}
