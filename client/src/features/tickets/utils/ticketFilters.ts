import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_SORTS,
  TICKET_STATUSES,
} from '../../../config/constants'
import type { TicketFilters } from '../types'

// The server rejects a longer `q` with a 400, so cap it here too
export const MAX_SEARCH_LENGTH = 100

// Day 7 – generic: returns `T | undefined`, so a status param can only ever become a real TicketStatus
// Day 6 – narrowing: the URL is untrusted text; `find` only returns a value that is really in the allowed list
function pickOneOf<T extends string>(allowed: readonly T[], raw: string | null): T | undefined {
  return allowed.find((option) => option === raw)
}

// Day 20 – query params: URL text → typed TicketFilters. Anything invalid is dropped, never sent to the API
export function parseTicketFilters(params: URLSearchParams): TicketFilters {
  const rawPage = Number(params.get('page'))
  // Day 22 – an id is a positive whole number. The server answers 400 to anything else, so "?agentId=abc" is dropped here
  const rawAgentId = Number(params.get('agentId'))
  const q = params.get('q')?.trim().slice(0, MAX_SEARCH_LENGTH)

  return {
    status: pickOneOf(TICKET_STATUSES, params.get('status')),
    priority: pickOneOf(TICKET_PRIORITIES, params.get('priority')),
    category: pickOneOf(TICKET_CATEGORIES, params.get('category')),
    agentId: Number.isInteger(rawAgentId) && rawAgentId > 0 ? rawAgentId : undefined,
    sort: pickOneOf(TICKET_SORTS, params.get('sort')),
    // `||` (not `??`) on purpose: an empty q is the same as no q
    q: q || undefined,
    page: Number.isInteger(rawPage) && rawPage > 1 ? rawPage : undefined,
  }
}

// Day 20 – query params: typed filters → URL text. Defaults (page 1, sort "newest") are left out to keep URLs short
export function toSearchParams(filters: TicketFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.priority) params.set('priority', filters.priority)
  if (filters.category) params.set('category', filters.category)
  if (filters.agentId) params.set('agentId', String(filters.agentId))
  if (filters.q) params.set('q', filters.q)
  if (filters.sort && filters.sort !== 'newest') params.set('sort', filters.sort)
  if (filters.page && filters.page > 1) params.set('page', String(filters.page))
  return params
}
