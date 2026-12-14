import { request } from '../../../api/client'
import type { Agent } from '../types'

export const agentsApi = {
  list(signal?: AbortSignal): Promise<Agent[]> {
    return request<Agent[]>('/agents', { signal })
  },
}
