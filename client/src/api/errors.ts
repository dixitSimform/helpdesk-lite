// Day 6 – the shape of the extra info an ApiError can carry
interface ApiErrorOptions {
  fieldErrors?: Record<string, string>
  body?: unknown
}

// Day 23 – a custom error class: `request()` throws it for every non-2xx response, so callers can read `status`
export class ApiError extends Error {
  // Fields are declared explicitly because `erasableSyntaxOnly` forbids constructor parameter properties
  status: number
  fieldErrors?: Record<string, string>
  body?: unknown

  constructor(status: number, message: string, options: ApiErrorOptions = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = options.fieldErrors
    this.body = options.body
  }
}

// Day 6 – type guard: the `err is ApiError` return type narrows `unknown` for the caller
export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError
}

// Day 6 – narrowing `unknown`: ApiError → Error → string → fallback
export function getErrorMessage(err: unknown): string {
  if (isApiError(err)) {
    if (err.status === 401) return 'Please sign in again'
    if (err.status === 403) return "You don't have permission to do that"
    if (err.status === 404) return 'Not found'
    if (err.status >= 500) return 'The server had a problem'
    // 400 and 409 carry a message written for the user (e.g. "Validation failed")
    return err.message
  }

  if (err instanceof Error) {
    // Day 17 – an aborted fetch rejects with an AbortError: it is not a failure, the caller cancelled it
    if (err.name === 'AbortError') return 'Request was cancelled'
    // Day 23 – fetch rejects with a TypeError when the network or the server is unreachable
    if (err instanceof TypeError) return "Can't reach the server. Is it running?"
    return err.message
  }

  if (typeof err === 'string') return err

  return 'Something went wrong'
}

// Day 17 – cleanup: aborting a fetch makes it reject with an AbortError. That is not a failure to show, so callers ignore it
export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}
