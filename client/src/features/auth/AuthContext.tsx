import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { setUnauthorizedHandler } from '../../api/client'
import { queryCache } from '../../api/queryCache'
import { useUiStore } from '../../stores/uiStore'
import { setToken, clearToken, getToken } from '../../api/tokenStorage'
import { authApi } from './api/authApi'
import type { AuthUser, RegisterRequest } from './types'

// Day 6 – discriminated union: `status` says which other fields exist, so `user` is only reachable once narrowed to 'signedIn'
export type AuthState =
  | { status: 'checking' }
  | { status: 'signedOut'; reason?: 'expired' }
  | { status: 'signedIn'; user: AuthUser }

interface AuthContextValue {
  state: AuthState
  login: (email: string, password: string) => Promise<void>
  register: (values: RegisterRequest) => Promise<void>
  logout: () => void
}

// Day 29 – Context: `undefined` is the "no provider above me" value, which useAuth() turns into a clear error
const AuthContext = createContext<AuthContextValue | undefined>(undefined)

// Day 29 – why auth suits Context: almost every component needs "who is signed in" (header, route guards, admin-only buttons),
// it changes rarely, and passing it down as props through every layer would be noise
export function AuthProvider({ children }: { children: ReactNode }) {
  // Day 15 – lazy initial state: with a stored token we start in 'checking' (it must be verified with the server first),
  // without one there is nothing to wait for. The function runs once, on the first render only
  const [state, setState] = useState<AuthState>(() => (getToken() ? { status: 'checking' } : { status: 'signedOut' }))
  // Day 31 – the TanStack cache (tickets) is cleared when a session ends, just like the hand-made one below
  const queryClient = useQueryClient()

  // Day 22 – 401 handling: the HTTP client calls this on any 401, and the token is already cleared by then
  useEffect(() => {
    setUnauthorizedHandler(() => {
      // Day 30 – an expired session ends like a logout, so the cached data goes too (see logout below)
      queryCache.clear()
      queryClient.clear()
      useUiStore.getState().clearRecentlyViewed()
      setState({ status: 'signedOut', reason: 'expired' })
    })
    // Day 17 – cleanup: unregister when the provider unmounts
    return () => setUnauthorizedHandler(undefined)
  }, [queryClient])

  // Day 3, 17 – effect on mount: restore the session after a reload by asking the server who the stored token belongs to
  useEffect(() => {
    if (!getToken()) return

    // Day 17 – cleanup: abort the request on unmount (StrictMode mounts twice in development)
    const controller = new AbortController()
    authApi
      .me(controller.signal)
      .then((user) => setState({ status: 'signedIn', user }))
      .catch(() => {
        if (controller.signal.aborted) return
        // A 401 already set 'expired' through the handler above; keep that, otherwise (network error…) just sign out
        setState((current) => (current.status === 'signedOut' ? current : { status: 'signedOut' }))
      })

    return () => controller.abort()
  }, [])

  // Day 16 – useCallback: the functions only use setState (which React guarantees never changes) and imports, so they are
  // created once. Without it every render of the provider makes three new functions, and the memoised `value` below would be new too.
  // Errors (wrong password, duplicate email…) are not caught here: the form that called login() shows them
  const login = useCallback(async (email: string, password: string): Promise<void> => {
    const { accessToken, user } = await authApi.login({ email, password })
    // Day 22 – the token is kept in localStorage, so request() can attach it to every later call
    setToken(accessToken)
    setState({ status: 'signedIn', user })
  }, [])

  const register = useCallback(async (values: RegisterRequest): Promise<void> => {
    const { accessToken, user } = await authApi.register(values)
    setToken(accessToken)
    setState({ status: 'signedIn', user })
  }, [])

  const logout = useCallback((): void => {
    clearToken()
    // Day 30 – privacy: the cache is module-level, so it outlives this user's session. Without clearing it, the next person who
    // signs in on this browser tab would be shown the previous user's customers and agents until each list was refetched
    queryCache.clear()
    // Day 31 – the same rule for TanStack Query: clear() drops every query and mutation, so the next user starts with an empty cache
    queryClient.clear()
    // Day 31 – the store is not React state: this function is not a component, so it reads the store with getState(). "Recently
    // viewed" is about one person's work, so it goes with the session. compactView stays: it is a preference of this browser
    useUiStore.getState().clearRecentlyViewed()
    setState({ status: 'signedOut' })
  }, [queryClient])

  // Day 29 – re-renders: React re-renders EVERY component that calls useAuth() whenever this object is a new one (compared
  // with Object.is), however deep it sits. Those are AppLayout, RequireAuth, RequireRole, DashboardPage, TicketListPage,
  // TicketNewPage, SettingsPage, LoginPage and RegisterPage. They should re-render when `state` changes (sign in, sign out, a 401),
  // and only then. Day 15 – useMemo keeps the SAME object while `state` is unchanged, so a re-render of AuthProvider
  // itself (e.g. its parent re-rendering) no longer drags all of them along. The functions are stable, so `state` is the only dependency
  const value = useMemo(() => ({ state, login, register, logout }), [state, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Day 16 – custom hook: components call useAuth() instead of useContext(AuthContext) and never see `undefined`.
// Day 29 – it throws outside <AuthProvider>: a forgotten provider fails loudly, instead of every consumer crashing later on `undefined.state`
// eslint-disable-next-line react/only-export-components -- the hook and its provider belong together
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return value
}
