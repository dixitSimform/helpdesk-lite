import { AGENTS_STALE_TIME } from '../../../config/constants'
import { useCachedQuery } from '../../../shared/hooks/useCachedQuery'
import type { CachedQueryResult } from '../../../shared/hooks/useCachedQuery'
import { agentsApi } from '../api/agentsApi'
import type { Agent } from '../types'

// Day 30 – the cache key. Every screen that asks for agents uses this one key, so they all share one cached list
export const AGENTS_KEY = 'agents'

// Day 16 – custom hook: the agent list as cached server state. Fresh for 5 minutes, because agents rarely change
export function useAgents(): CachedQueryResult<Agent[]> {
  return useCachedQuery(AGENTS_KEY, (signal) => agentsApi.list(signal), { staleTime: AGENTS_STALE_TIME })
}
