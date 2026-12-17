import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, isAbortError, isApiError } from '../../../api/errors'
import { customersApi } from '../api/customersApi'
import type { Customer } from '../types'

// Day 25 – async states, plus "not-found": a missing customer (404) is not a failure
export type CustomerState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found' }
  | { status: 'success'; data: Customer }

// A finished request, tagged with the request it answered
interface Settled {
  requestKey: string
  outcome: Exclude<CustomerState, { status: 'loading' }>
}

// Day 16 – custom hook: loads one customer. `id` is undefined when the URL isn't a valid id
export function useCustomer(id: number | undefined): { state: CustomerState; reload: () => void } {
  const [settled, setSettled] = useState<Settled | undefined>(undefined)
  const [reloadKey, setReloadKey] = useState(0)
  const requestKey = `${id}:${reloadKey}`

  useEffect(() => {
    // Day 22 – an invalid id (/customers/abc) can never exist, so skip the request entirely
    if (id === undefined) return

    // Day 17 – cleanup: moving to another customer or leaving the page cancels this request
    const controller = new AbortController()

    customersApi
      .get(id, controller.signal)
      .then((customer) => setSettled({ requestKey, outcome: { status: 'success', data: customer } }))
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        // Day 20 – the status code tells "no such customer" (404) apart from "something broke"
        if (isApiError(err) && err.status === 404) {
          setSettled({ requestKey, outcome: { status: 'not-found' } })
          return
        }
        setSettled({ requestKey, outcome: { status: 'error', message: getErrorMessage(err) } })
      })

    return () => controller.abort()
  }, [id, requestKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  // Day 18 – "loading" is derived, never set inside the effect
  let state: CustomerState
  if (id === undefined) state = { status: 'not-found' }
  else if (settled?.requestKey === requestKey) state = settled.outcome
  else state = { status: 'loading' }

  return { state, reload }
}
