import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, isAbortError } from '../../../api/errors'
import type { Paginated } from '../../../api/types'
import type { AsyncState } from '../../../shared/types'
import { ticketsApi } from '../api/ticketsApi'
import type { TicketFilters, TicketView } from '../types'

type TicketsState = AsyncState<Paginated<TicketView>>

interface UseTicketsResult {
  state: TicketsState
  reload: () => void
}

// A finished request (success or error), tagged with the request it answered
interface Settled {
  requestKey: string
  outcome: Exclude<TicketsState, { status: 'loading' }>
}

// Day 16 – custom hook: the fetching that Step 13 wrote inside the page now lives here, so any component can use it.
// Rules of Hooks: it must be called at the top level of a component, never inside an `if`, loop or callback
export function useTickets(filters: TicketFilters): UseTicketsResult {
  const [settled, setSettled] = useState<Settled | undefined>(undefined)
  const [reloadKey, setReloadKey] = useState(0)

  const { status, priority, category, agentId, customerId, q, sort, page, pageSize } = filters

  // Identifies "this exact request". It changes when any filter changes or when reload() is called
  const requestKey = JSON.stringify([status, priority, category, agentId, customerId, q, sort, page, pageSize, reloadKey])

  // Day 17 – dependency array: the list below holds primitives (strings, numbers, undefined), which React compares by value.
  // An object like `filters` is compared by reference: if the caller builds a new one on every render, the effect would
  // re-run after EVERY render, and since it sets state, that causes another render, and so on: an infinite fetch loop
  useEffect(() => {
    // Day 17 – cleanup: changing a filter or leaving the page cancels the previous request, so an old, slow response
    // can never overwrite a newer one
    const controller = new AbortController()

    ticketsApi
      .list({ status, priority, category, agentId, customerId, q, sort, page, pageSize }, controller.signal)
      .then((data) => setSettled({ requestKey, outcome: { status: 'success', data } }))
      .catch((err: unknown) => {
        // Day 17 – an aborted request is not an error to show (and the component may be gone)
        if (isAbortError(err)) return
        setSettled({ requestKey, outcome: { status: 'error', message: getErrorMessage(err) } })
      })

    return () => controller.abort()
  }, [status, priority, category, agentId, customerId, q, sort, page, pageSize, requestKey])

  // Day 18 – common mistake: calling setState('loading') inside the effect causes an extra render. "Loading" is derived instead:
  // if the stored result answers an older request, we are waiting for the new one (and never show stale tickets)
  const state: TicketsState = settled?.requestKey === requestKey ? settled.outcome : { status: 'loading' }

  // Day 16 – useCallback: `reload` keeps the same identity between renders, so it is safe to pass down or list as a dependency
  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  return { state, reload }
}
