import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getErrorMessage, isAbortError } from '../../api/errors'
import { queryCache } from '../../api/queryCache'

interface CachedQueryOptions {
  // Day 30 – how long (ms) a copy counts as fresh. Younger than this: used as it is. Older: still shown, but refetched
  staleTime: number
}

export interface CachedQueryResult<T> {
  data: T | undefined
  // The message of the last failed fetch. `data` can still be set: an old copy is kept when a refresh fails
  error: string | undefined
  // Day 30 – isLoading: there is NOTHING to show yet (first visit). This is the only time a spinner is right
  isLoading: boolean
  // Day 30 – isFetching: a request is running, whether or not there is data to show. With data it means "Updating…"
  isFetching: boolean
  refetch: () => void
}

// The last failed request. Tagged with the key so an error is never shown for a different key
interface Failure {
  key: string
  message: string
}

function isStale(key: string, staleTime: number): boolean {
  const entry = queryCache.getEntry(key)
  return entry === undefined || Date.now() - entry.fetchedAt >= staleTime
}

// Day 30 – stale-while-revalidate: return the cached copy IMMEDIATELY, and when it is stale fetch a new one in the background.
// Stale data is not wrong: it was true when it arrived, and showing it at once beats showing a spinner.
// Not done here (TanStack Query does it in Step 24): two hooks with the same key mounting together send two requests
export function useCachedQuery<T>(
  key: string,
  fetcher: (signal: AbortSignal) => Promise<T>,
  { staleTime }: CachedQueryOptions,
): CachedQueryResult<T> {
  // Day 30 – external store: the cache lives outside React, so useSyncExternalStore re-renders this component whenever the
  // cache changes and the entry this key points to is a different object
  const entry = useSyncExternalStore(queryCache.subscribe, () => queryCache.getEntry(key))
  // Day 30 – the store also says whether a request for this key is running, so `isFetching` needs no state of ours
  const isFetching = useSyncExternalStore(queryCache.subscribe, () => queryCache.isFetching(key))
  // Day 11 – state is only set when a request ENDS (never synchronously in an effect)
  const [failure, setFailure] = useState<Failure | undefined>(undefined)

  // Day 15 – useRef: the fetcher is usually an inline arrow (a new function every render). Reading it through a ref means the
  // effects below don't re-run because of it. The ref is updated in an effect, as React asks, and this effect runs first
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })
  // The request in flight, so a newer one (or leaving the page) can cancel it
  const controllerRef = useRef<AbortController | undefined>(undefined)

  const fetchNow = useCallback(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    queryCache.fetchStarted(key)
    fetcherRef
      .current(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        queryCache.setEntry(key, data)
        setFailure(undefined)
      })
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        setFailure({ key, message: getErrorMessage(err) })
      })
      // Day 3 – finally: runs after success, failure and abort alike, so the "running" count can never get stuck
      .finally(() => queryCache.fetchEnded(key))
  }, [key])

  // Day 17 – cleanup: leaving the page, or switching to another key, cancels the request that is still running
  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [key])

  // Day 3 – effect on mount: fresh data is used as it is, anything else (missing or stale) is fetched now
  useEffect(() => {
    if (isStale(key, staleTime)) fetchNow()
  }, [key, staleTime, fetchNow])

  // Day 30 – refetch on focus: the user may have been away for an hour, so check again when they come back
  useEffect(() => {
    function handleFocus() {
      if (isStale(key, staleTime)) fetchNow()
    }
    window.addEventListener('focus', handleFocus)
    // Day 17 – cleanup: without this, every visit to the page would leave one more listener behind
    return () => window.removeEventListener('focus', handleFocus)
  }, [key, staleTime, fetchNow])

  // Day 30 – invalidation: a mutation elsewhere called queryCache.invalidate(prefix). If it matches this key, refetch now
  useEffect(() => {
    return queryCache.subscribe((event) => {
      if (event.type === 'invalidate' && key.startsWith(event.prefix)) fetchNow()
    })
  }, [key, fetchNow])

  // A new attempt is running, so an old failure no longer describes the situation
  const error = !isFetching && failure?.key === key ? failure.message : undefined

  return {
    // The cache stores `unknown` (it holds many kinds of data), and each key is always filled by the same fetcher, so the cast is safe
    data: entry?.data as T | undefined,
    error,
    // Day 18 – isLoading is derived from what we already have, not stored
    isLoading: entry === undefined && error === undefined,
    isFetching,
    refetch: fetchNow,
  }
}
