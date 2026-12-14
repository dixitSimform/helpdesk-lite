// Day 6 – union type: a role can only be one of these two strings
export type Role = 'agent' | 'admin'

// Day 5 – interface: the signed-in agent exactly as POST /auth/login and GET /auth/me return it (no passwordHash)
export interface AuthUser {
  id: number
  name: string
  email: string
  role: Role
  createdAt: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
}
