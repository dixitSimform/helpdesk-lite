import type { ReactNode } from 'react'
import { useAuth } from './AuthContext'
import type { Role } from './types'

interface RequireRoleProps {
  role: Role
  children: ReactNode
  // Day 12 – conditional rendering: what to show instead (nothing by default)
  fallback?: ReactNode
}

// Hides UI only. The server still enforces the role (403), so this is about a tidy screen, not security
export function RequireRole({ role, children, fallback = null }: RequireRoleProps) {
  const { state } = useAuth()

  if (state.status === 'signedIn' && state.user.role === role) {
    return children
  }
  return fallback
}
