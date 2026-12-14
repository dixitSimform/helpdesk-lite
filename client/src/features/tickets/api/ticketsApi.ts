import { request } from '../../../api/client'
import type { Paginated } from '../../../api/types'
import { PAGE_SIZE } from '../../../config/constants'
import type {
  TicketChanges,
  TicketFilters,
  TicketFormValues,
  TicketReplaceValues,
  TicketStats,
  TicketView,
  TicketWithRelations,
} from '../types'
import { toCreateRequest, toReplaceRequest, toTicketView } from './mappers'

// Day 23 – API service layer: components call ticketsApi.list(), never fetch(). The URLs and body shapes live here only
export const ticketsApi = {
  // Day 24 – CRUD "read": TicketFilters → query params, then every item of the page goes through the mapper
  async list(filters: TicketFilters, signal?: AbortSignal): Promise<Paginated<TicketView>> {
    const page = await request<Paginated<TicketWithRelations>>('/tickets', {
      params: { ...filters, pageSize: filters.pageSize ?? PAGE_SIZE },
      signal,
    })
    // An arrow, not `.map(toTicketView)`: map would pass the index as the second argument (`now`)
    return { ...page, items: page.items.map((dto) => toTicketView(dto)) }
  },

  stats(signal?: AbortSignal): Promise<TicketStats> {
    return request<TicketStats>('/tickets/stats', { signal })
  },

  async get(id: number, signal?: AbortSignal): Promise<TicketView> {
    return toTicketView(await request<TicketWithRelations>(`/tickets/${id}`, { signal }))
  },

  // Day 24 – CRUD "create": POST returns the new ticket (201)
  async create(values: TicketFormValues): Promise<TicketView> {
    const dto = await request<TicketWithRelations>('/tickets', { method: 'POST', body: toCreateRequest(values) })
    return toTicketView(dto)
  },

  // Day 24 – CRUD "update": PUT replaces the whole ticket, so every field must be sent
  async replace(id: number, values: TicketReplaceValues): Promise<TicketView> {
    const dto = await request<TicketWithRelations>(`/tickets/${id}`, { method: 'PUT', body: toReplaceRequest(values) })
    return toTicketView(dto)
  },

  // Day 24 – CRUD "update": PATCH sends only what changed
  async patch(id: number, changes: TicketChanges): Promise<TicketView> {
    const dto = await request<TicketWithRelations>(`/tickets/${id}`, { method: 'PATCH', body: changes })
    return toTicketView(dto)
  },

  // Day 24 – CRUD "delete": 204 has no body, so request<void> resolves to undefined
  remove(id: number): Promise<void> {
    return request<void>(`/tickets/${id}`, { method: 'DELETE' })
  },
}
