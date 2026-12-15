import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { isApiError, getErrorMessage } from '../../../api/errors'
import { Button, Card, Field, PageHeader, Spinner } from '../../../shared/components'
import { getFieldIds } from '../../../shared/utils/fieldIds'
import { useAuth } from '../AuthContext'
import styles from './AuthPage.module.css'

// Day 6 – narrowing `unknown`: router state is untyped, so check its shape before trusting `from`
function getRedirectPath(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const from = state.from
    if (typeof from === 'object' && from !== null && 'pathname' in from && typeof from.pathname === 'string') {
      const search = 'search' in from && typeof from.search === 'string' ? from.search : ''
      return from.pathname + search
    }
  }
  return '/'
}

// Day 19 – routing: public route, rendered outside AppLayout so there's no navigation
export default function LoginPage() {
  const { state, login } = useAuth()
  const location = useLocation()

  // Day 11, 13 – controlled inputs: React state is the single source of truth for what the fields show
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (state.status === 'checking') {
    return <Spinner label="Checking your session…" />
  }

  // Day 20 – redirect back: a signed-in user has no business here. This also runs right after a successful login(),
  // so that is what takes the user back to the page they originally asked for
  if (state.status === 'signedIn') {
    return <Navigate to={getRedirectPath(location.state)} replace />
  }

  // Day 8 – typed event: the generic says which element the change came from
  function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.target.value)
  }

  function handlePasswordChange(event: ChangeEvent<HTMLInputElement>) {
    setPassword(event.target.value)
  }

  // Day 14 – form submission: preventDefault stops the browser from reloading the page
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    // Day 3 – async flow: try/catch around the awaited call
    try {
      await login(email, password)
    } catch (err) {
      // Day 22 – a 401 from login means wrong credentials; the typed email stays in the field because the state is kept
      setError(isApiError(err) && err.status === 401 ? 'Invalid email or password' : getErrorMessage(err))
      setIsSubmitting(false)
    }
  }

  const { errorId } = getFieldIds('login-form')

  return (
    <main className={styles.page}>
      <Card>
        <PageHeader title="Sign in" />

        {state.reason === 'expired' && (
          <p className={styles.notice} role="status">
            Your session expired, please sign in again
          </p>
        )}

        <form onSubmit={handleSubmit} aria-describedby={error ? errorId : undefined}>
          {error && (
            <p id={errorId} className={styles.formError} role="alert">
              {error}
            </p>
          )}

          <Field label="Email" htmlFor="login-email">
            <input
              id="login-email"
              className={styles.input}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={handleEmailChange}
              aria-invalid={Boolean(error)}
            />
          </Field>

          <Field label="Password" htmlFor="login-password">
            <input
              id="login-password"
              className={styles.input}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={handlePasswordChange}
              aria-invalid={Boolean(error)}
            />
          </Field>

          {/* Day 25 – disabled action: no double submits while the request is running */}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <p className={styles.switch}>
          No account yet? <Link to="/register">Create one</Link>
        </p>
      </Card>

      {/* Day 12 – conditional rendering: dev builds only; Vite replaces import.meta.env.DEV with false in production */}
      {import.meta.env.DEV && (
        <aside className={styles.hintBox}>
          <p>Seed accounts (development only), password Password123!</p>
          <ul>
            <li>admin@helpdesk.test (admin)</li>
            <li>ravi@helpdesk.test (agent)</li>
            <li>meera@helpdesk.test (agent)</li>
          </ul>
        </aside>
      )}
    </main>
  )
}
