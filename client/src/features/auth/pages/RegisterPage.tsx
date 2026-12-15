import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { Button, Card, Field, PageHeader, Spinner } from '../../../shared/components'
import { getFieldIds } from '../../../shared/utils/fieldIds'
import { useAuth } from '../AuthContext'
import styles from './AuthPage.module.css'

// Day 7 – generic mapped type: one optional message per form field (Step 17 builds a reusable version)
type RegisterErrors = Partial<Record<'name' | 'email' | 'password', string>>

// Simple checks only; Step 17 adds the full validation. The server repeats them, so these just save a round trip
function validate(values: { name: string; email: string; password: string }): RegisterErrors {
  const errors: RegisterErrors = {}
  if (values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters'
  if (!values.email.includes('@')) errors.email = 'Enter a valid email address'
  if (values.password.length < 8) errors.password = 'Password must be at least 8 characters'
  return errors
}

// Day 19 – routing: public route, rendered outside AppLayout so there's no navigation
export default function RegisterPage() {
  const { state, register } = useAuth()

  // Day 11 – one state object for the whole form, updated by field name
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (state.status === 'checking') {
    return <Spinner label="Checking your session…" />
  }

  // register() signs the user in, so this redirect is also what leaves the page after success
  if (state.status === 'signedIn') {
    return <Navigate to="/" replace />
  }

  // Day 8 – typed event; Day 11 – functional updater keeps the other fields; the input's `name` picks the key
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setIsSubmitting(true)
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password })
    } catch (err) {
      // Day 22 – 409 Conflict: the request was fine but the email already exists
      if (isApiError(err) && err.status === 409) {
        setErrors({ email: 'This email is already registered' })
      } else if (isApiError(err) && err.status === 400 && err.fieldErrors) {
        // Day 6 – narrowing: the server's field messages are plain strings keyed by field name
        setErrors({ name: err.fieldErrors.name, email: err.fieldErrors.email, password: err.fieldErrors.password })
      } else {
        setFormError(getErrorMessage(err))
      }
      setIsSubmitting(false)
    }
  }

  const nameIds = getFieldIds('register-name')
  const emailIds = getFieldIds('register-email')
  const passwordIds = getFieldIds('register-password')

  return (
    <main className={styles.page}>
      <Card>
        <PageHeader title="Create an account" />

        {/* Day 14 – noValidate: our own checks show the messages, not the browser's pop-ups */}
        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className={styles.formError} role="alert">
              {formError}
            </p>
          )}

          <Field label="Name" htmlFor="register-name" error={errors.name}>
            <input
              id="register-name"
              name="name"
              className={styles.input}
              autoComplete="name"
              value={values.name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? nameIds.errorId : undefined}
            />
          </Field>

          <Field label="Email" htmlFor="register-email" error={errors.email}>
            <input
              id="register-email"
              name="email"
              className={styles.input}
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? emailIds.errorId : undefined}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="register-password"
            hint="At least 8 characters, with a letter and a number"
            error={errors.password}
          >
            <input
              id="register-password"
              name="password"
              className={styles.input}
              type="password"
              autoComplete="new-password"
              value={values.password}
              onChange={handleChange}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? `${passwordIds.hintId} ${passwordIds.errorId}` : passwordIds.hintId}
            />
          </Field>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <p className={styles.switch}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </Card>
    </main>
  )
}
