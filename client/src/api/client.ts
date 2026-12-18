import { env } from '../config/env'
import { useUiStore } from '../stores/uiStore'
import { ApiError } from './errors'
import type { ApiErrorBody } from './types'
import { clearToken, getToken } from './tokenStorage'

// Day 7 – a union of the only values a query param may have; `undefined` and '' are skipped when the URL is built
type QueryParams = Record<string, string | number | boolean | undefined>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  params?: QueryParams
  body?: unknown
  signal?: AbortSignal
  // Login and register must not send a token (and a 401 there just means "wrong password")
  auth?: boolean
}

// Day 6 – callback hook-in: the client can't import React code, so the auth context registers a function here (Step 12)
let onUnauthorized: (() => void) | undefined

export function setUnauthorizedHandler(handler: (() => void) | undefined): void {
  onUnauthorized = handler
}

// Day 22 – query string: URLSearchParams handles encoding (spaces, &, …) so we never concatenate by hand
function buildUrl(path: string, params?: QueryParams): string {
  const url = `${env.apiUrl}${path}`
  if (!params) return url

  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    search.set(key, String(value))
  }

  const query = search.toString()
  return query ? `${url}?${query}` : url
}

// Day 6 – narrowing `unknown`: the error body came from outside, so check its shape before trusting it
function isErrorBody(value: unknown): value is Partial<ApiErrorBody> {
  return typeof value === 'object' && value !== null
}

// Day 23 – response handling: an error response may not be JSON at all (a proxy page, an empty body)
async function toApiError(res: Response): Promise<ApiError> {
  let body: unknown
  try {
    body = await res.json()
  } catch {
    body = undefined
  }

  if (isErrorBody(body)) {
    const message = typeof body.message === 'string' ? body.message : res.statusText
    return new ApiError(res.status, message, { fieldErrors: body.fieldErrors, body })
  }
  return new ApiError(res.status, res.statusText, { body })
}

// Day 7 – generic function: the caller says what shape it expects, e.g. request<Paginated<Ticket>>('/tickets')
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', params, body, signal, auth = true } = options

  // Day 22 – headers: Content-Type describes the body, Authorization says who is asking
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  // Dev helper from Step 3: asks the server to answer with a 500 on purpose.
  // Day 31 – Zustand outside React: request() is a plain function, so it cannot call a hook or useContext. getState() reads the
  // store's current value from anywhere, with no component and no subscription
  if (useUiStore.getState().simulateErrors) headers['X-Simulate-Error'] = 'true'

  // Day 23 – fetch: it only rejects when the network fails (a TypeError); a 404 or 500 still resolves
  const res = await fetch(buildUrl(path, params), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  // Day 23 – check `res.ok` ourselves, because fetch treats every HTTP status as a success
  if (!res.ok) {
    // Authenticated request + 401 = the token is missing, wrong or expired
    if (res.status === 401 && auth) {
      clearToken()
      onUnauthorized?.()
    }
    throw await toApiError(res)
  }

  // Day 23 – 204 No Content has no body, so calling res.json() would throw
  if (res.status === 204) return undefined as T

  return (await res.json()) as T
}
