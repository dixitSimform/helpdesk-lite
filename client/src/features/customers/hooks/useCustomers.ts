import { CUSTOMERS_STALE_TIME } from '../../../config/constants'
import { useCachedQuery } from '../../../shared/hooks/useCachedQuery'
import type { CachedQueryResult } from '../../../shared/hooks/useCachedQuery'
import { customersApi } from '../api/customersApi'
import type { Customer } from '../types'

// Day 30 – the cache key. Mutations call queryCache.invalidate(CUSTOMERS_KEY) to mark every 'customers…' entry stale
export const CUSTOMERS_KEY = 'customers'

// Day 16 – custom hook: the customer list as cached server state. Fresh for 30 seconds, because anyone can add a customer
export function useCustomers(): CachedQueryResult<Customer[]> {
  return useCachedQuery(CUSTOMERS_KEY, (signal) => customersApi.list(signal), { staleTime: CUSTOMERS_STALE_TIME })
}
