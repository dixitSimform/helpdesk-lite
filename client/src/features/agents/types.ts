import type { Role } from '../auth/types'

// Day 5 – interface: the short form the API nests inside a ticket or a comment
export interface AgentSummary {
  id: number
  name: string
}

// Day 5 – interface: one item of GET /agents (used for the assignee dropdown)
export interface Agent extends AgentSummary {
  email: string
  role: Role
  createdAt: string
}
