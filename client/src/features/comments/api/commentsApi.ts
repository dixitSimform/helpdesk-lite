import { request } from '../../../api/client'
import type { Comment, CreateCommentRequest } from '../types'

// Day 22 – nested route: comments belong to a ticket, so the ticket id is part of the path
export const commentsApi = {
  list(ticketId: number, signal?: AbortSignal): Promise<Comment[]> {
    return request<Comment[]>(`/tickets/${ticketId}/comments`, { signal })
  },

  create(ticketId: number, values: CreateCommentRequest): Promise<Comment> {
    return request<Comment>(`/tickets/${ticketId}/comments`, { method: 'POST', body: values })
  },
}
