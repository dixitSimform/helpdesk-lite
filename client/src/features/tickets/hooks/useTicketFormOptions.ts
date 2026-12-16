import { useEffect, useState } from 'react'
import { getErrorMessage, isAbortError } from '../../../api/errors'
import type { AsyncState } from '../../../shared/types'
import { agentsApi } from '../../agents/api/agentsApi'
import type { Agent } from '../../agents/types'
import { customersApi } from '../../customers/api/customersApi'
import type { Customer } from '../../customers/types'

export interface TicketFormOptions {
  customers: Customer[]
  agents: Agent[]
}

interface Settled {
  requestKey: number
  outcome: Exclude<AsyncState<TicketFormOptions>, { status: 'loading' }>
}

// Day 16 – custom hook: loads what the form's customer and agent selects need, and hides the fetching details
export function useTicketFormOptions(): { state: AsyncState<TicketFormOptions>; reload: () => void } {
  const [settled, setSettled] = useState<Settled | undefined>(undefined)
  // Day 11 – state update: bumping the number re-runs the effect below ("Try again")
  const [requestKey, setRequestKey] = useState(0)

  useEffect(() => {
    // Day 17 – cleanup: abort both requests if the form unmounts (e.g. after the redirect)
    const controller = new AbortController()

    // Day 3 – Promise.all: both lists load at the same time
    Promise.all([customersApi.list(controller.signal), agentsApi.list(controller.signal)])
      .then(([customers, agents]) =>
        setSettled({ requestKey, outcome: { status: 'success', data: { customers, agents } } }),
      )
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        setSettled({ requestKey, outcome: { status: 'error', message: getErrorMessage(err) } })
      })

    return () => controller.abort()
  }, [requestKey])

  // Day 18 – "loading" is derived: a stored result for an older request means we are still waiting
  const state: AsyncState<TicketFormOptions> =
    settled?.requestKey === requestKey ? settled.outcome : { status: 'loading' }

  return { state, reload: () => setRequestKey((key) => key + 1) }
}
