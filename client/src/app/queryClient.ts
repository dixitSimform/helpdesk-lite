import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '../api/errors'

// Day 31 – retry policy: a 4xx answer means "your request is wrong" (401 not signed in, 403 not allowed, 404 not found,
// 400 invalid). Asking again gives the same answer, so it is not retried. A network error or a 5xx may be a hiccup: retry once
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && error.status >= 400 && error.status < 500) return false
  return failureCount < 1
}

// Day 31 – QueryClient: owns the cache for every query. One instance for the whole app, created OUTSIDE any component so a
// re-render can never replace it (and lose the cache)
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Day 30 – stale time: for 30 s a cached result is "fresh" and shown without a request. After that it is shown at
      // once AND refetched in the background. (Compare the hand-made cache of Step 23)
      staleTime: 30_000,
      retry: shouldRetry,
    },
  },
})
