// Day 30 – server state: a copy of data the API owns. Keeping the copy in ONE module-level store (instead of a useState in every
// component) lets every screen that asks for "agents" share it. This is a tiny version of what TanStack Query does (Step 24)

interface CacheEntry {
  data: unknown
  // Day 30 – when the copy arrived (ms since 1970). "Stale" is worked out from this: now - fetchedAt > staleTime
  fetchedAt: number
}

// What subscribers are told. A hook uses it to decide whether the change concerns its key
export type CacheEvent =
  | { type: 'set'; key: string }
  | { type: 'fetching'; key: string }
  | { type: 'invalidate'; prefix: string }
  | { type: 'clear' }

type Listener = (event: CacheEvent) => void

// Day 1 – Map: key → entry. Module-level, so it lives as long as the page does and is shared by every importer
const entries = new Map<string, CacheEntry>()
// How many requests are running for each key. A count, not a boolean: two screens can fetch the same key at once
const fetchCounts = new Map<string, number>()
const listeners = new Set<Listener>()

function notify(event: CacheEvent): void {
  listeners.forEach((listener) => listener(event))
}

export const queryCache = {
  // Day 30 – returns the SAME object until the entry is replaced, which useSyncExternalStore relies on to skip re-renders
  getEntry(key: string): CacheEntry | undefined {
    return entries.get(key)
  },

  setEntry(key: string, data: unknown): void {
    entries.set(key, { data, fetchedAt: Date.now() })
    notify({ type: 'set', key })
  },

  // Day 30 – "is a request running?" is kept here too, not in each component's state: a component that starts a fetch from an
  // effect would otherwise have to call setState inside that effect. Reading it from the store keeps `isFetching` derived
  fetchStarted(key: string): void {
    fetchCounts.set(key, (fetchCounts.get(key) ?? 0) + 1)
    notify({ type: 'fetching', key })
  },

  fetchEnded(key: string): void {
    fetchCounts.set(key, Math.max(0, (fetchCounts.get(key) ?? 0) - 1))
    notify({ type: 'fetching', key })
  },

  isFetching(key: string): boolean {
    return (fetchCounts.get(key) ?? 0) > 0
  },

  // Day 30 – invalidation (after a mutation): the data is NOT thrown away, only marked stale (fetchedAt = 0). Screens keep
  // showing it while the mounted hooks refetch, and a screen that is not mounted refetches the next time it opens.
  // The prefix 'customers' matches 'customers' and, later, 'customers/5'
  invalidate(prefix: string): void {
    for (const [key, entry] of entries) {
      if (key.startsWith(prefix)) entries.set(key, { ...entry, fetchedAt: 0 })
    }
    notify({ type: 'invalidate', prefix })
  },

  // Day 30 – drops everything. Used on logout: the next user must never be shown the previous user's data
  clear(): void {
    entries.clear()
    notify({ type: 'clear' })
  },

  // Day 30 – subscribers: a listener is told about every change. Returns the function that removes it (Day 17 – cleanup)
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
