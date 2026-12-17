import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, isAbortError } from '../../../api/errors'
import type { AsyncState } from '../../../shared/types'
import { customersApi } from '../api/customersApi'
import type { Customer } from '../types'

type CustomersState = AsyncState<Customer[]>

interface UseCustomersResult {
  state: CustomersState
  reload: () => void
  // Adds a customer the server just created to the list on screen, without fetching the list again
  addCustomer: (customer: Customer) => void
}

// A finished request, tagged with the request it answered
interface Settled {
  reloadKey: number
  outcome: Exclude<CustomersState, { status: 'loading' }>
}

function sortByName(customers: Customer[]): Customer[] {
  return [...customers].sort((a, b) => a.name.localeCompare(b.name))
}

// Day 16 – custom hook: fetching the customer list, with the same shape as useTickets
export function useCustomers(): UseCustomersResult {
  const [settled, setSettled] = useState<Settled | undefined>(undefined)
  const [reloadKey, setReloadKey] = useState(0)

  // Day 17 – dependency array: re-runs only when reload() bumps the key
  useEffect(() => {
    // Day 17 – cleanup: leaving the page cancels the request
    const controller = new AbortController()

    customersApi
      .list(controller.signal)
      .then((data) => setSettled({ reloadKey, outcome: { status: 'success', data } }))
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        setSettled({ reloadKey, outcome: { status: 'error', message: getErrorMessage(err) } })
      })

    return () => controller.abort()
  }, [reloadKey])

  // Day 18 – "loading" is derived: a stored result for an older reloadKey means the new one is still on its way
  const state: CustomersState = settled?.reloadKey === reloadKey ? settled.outcome : { status: 'loading' }

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  // Day 11 – updater function: builds the new list from the previous one. Only a loaded list can receive a customer
  const addCustomer = useCallback((customer: Customer) => {
    setSettled((current) => {
      if (current?.outcome.status !== 'success') return current
      return {
        reloadKey: current.reloadKey,
        outcome: { status: 'success', data: sortByName([...current.outcome.data, customer]) },
      }
    })
  }, [])

  return { state, reload, addCustomer }
}
