import type { AgentSummary } from '../agents/types'

// Day 5 – interface: one item of GET /tickets/:id/comments (a plain array, oldest first)
export interface Comment {
  id: number
  ticketId: number
  authorId: number
  body: string
  internal: boolean
  createdAt: string
  author: AgentSummary
}

// What the comment form sends. There is no authorId: the server takes the author from the token
export interface CreateCommentRequest {
  body: string
  internal: boolean
}
