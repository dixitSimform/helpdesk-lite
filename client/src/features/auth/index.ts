// Day 4 – modules: the feature's public API
export type { AuthUser, LoginRequest, LoginResponse, RegisterRequest, Role } from './types'
export { authApi } from './api/authApi'
export { AuthProvider, useAuth } from './AuthContext'
export type { AuthState } from './AuthContext'
export { RequireAuth } from './RequireAuth'
export { RequireRole } from './RequireRole'
