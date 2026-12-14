import { request } from '../../../api/client'
import type { AuthUser, LoginRequest, LoginResponse, RegisterRequest } from '../types'

export const authApi = {
  // Day 22 – auth: false, because there is no token yet (and a 401 here only means "wrong password")
  login(credentials: LoginRequest): Promise<LoginResponse> {
    return request<LoginResponse>('/auth/login', { method: 'POST', body: credentials, auth: false })
  },

  register(details: RegisterRequest): Promise<LoginResponse> {
    return request<LoginResponse>('/auth/register', { method: 'POST', body: details, auth: false })
  },

  // Sends the stored token; used later to restore the session after a page reload
  me(signal?: AbortSignal): Promise<AuthUser> {
    return request<AuthUser>('/auth/me', { signal })
  },
}
