import { useRef, useState } from 'react'
import type { ChangeEvent, FocusEvent, FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { selectSkipClientValidation, useUiStore } from '../../../stores/uiStore'
import { Button, Card, Field, PageHeader, Spinner } from '../../../shared/components'
import { getFieldIds } from '../../../shared/utils/fieldIds'
import { firstInvalidField, splitServerErrors } from '../../../shared/utils/validation'
import type { FieldErrors } from '../../../shared/utils/validation'
import { useAuth } from '../AuthContext'
import { validateRegister } from '../utils/validateRegister'
import type { RegisterValues } from '../utils/validateRegister'
import styles from './AuthPage.module.css'

type FieldName = keyof RegisterValues

// The fields in the order they appear on screen: "focus the first invalid field" walks this list
const FIELD_ORDER: readonly FieldName[] = ['name', 'email', 'password']

// Day 19 – routing: public route, rendered outside AppLayout so there's no navigation
export default function RegisterPage() {
  const { state, register } = useAuth()
  // Day 31 – selector: read only this flag. Hooks run before the early return below
  const skipClientValidation = useUiStore(selectSkipClientValidation)

  // Day 11 – one state object for the whole form, updated by field name
  const [values, setValues] = useState<RegisterValues>({ name: '', email: '', password: '' })
  // Day 26 – form state: the same pattern as TicketForm (touched fields, server errors, a form-level banner)
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [serverErrors, setServerErrors] = useState<FieldErrors<RegisterValues>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Day 15 – useRef: one input element per field, so an invalid submit can focus the first bad one
  const fieldRefs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({})

  if (state.status === 'checking') {
    return <Spinner label="Checking your session…" />
  }

  // register() signs the user in, so this redirect is also what leaves the page after success
  if (state.status === 'signedIn') {
    return <Navigate to="/" replace />
  }

  // Day 7 – derived state: the client's errors are worked out from `values` on every render, never stored
  // Dev only: "Skip client validation" turns them off so the server's 400 messages can be seen
  function getClientErrors(current: RegisterValues): FieldErrors<RegisterValues> {
    return skipClientValidation ? {} : validateRegister(current)
  }
  const clientErrors = getClientErrors(values)

  function getError(name: FieldName): string | undefined {
    return (touched[name] ? clientErrors[name] : undefined) ?? serverErrors[name]
  }

  // Day 8 – typed event; Day 11 – functional updater keeps the other fields; the input's `name` picks the key
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    // The server's message was about the old value, so editing the field clears it
    setServerErrors((current) => ({ ...current, [name]: undefined }))
  }

  // Day 26 – blur: leaving a field marks it touched, which is what makes its error appear
  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    const { name } = event.target
    setTouched((current) => ({ ...current, [name]: true }))
  }

  // Day 15 – callback ref: React calls it with the element when it mounts (and with null when it unmounts)
  function registerField(name: FieldName) {
    return (element: HTMLInputElement | null) => {
      fieldRefs.current[name] = element
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setServerErrors({})

    // Day 26 – a submit attempt counts as visiting every field, so all the errors show at once
    setTouched({ name: true, email: true, password: true })

    const invalidField = firstInvalidField(getClientErrors(values), FIELD_ORDER)
    if (invalidField) {
      fieldRefs.current[invalidField]?.focus()
      return
    }

    setIsSubmitting(true)
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password })
    } catch (err) {
      if (isApiError(err) && err.status === 409) {
        // Day 22 – 409 Conflict: the request was fine but the email already exists
        setServerErrors({ email: 'This email is already registered' })
        fieldRefs.current.email?.focus()
      } else if (isApiError(err) && err.fieldErrors) {
        // Day 26 – a 400 carries `fieldErrors`: matching keys go under their fields, the rest into the banner
        const { fieldErrors, unmatched } = splitServerErrors(err.fieldErrors, FIELD_ORDER)
        setServerErrors(fieldErrors)
        if (unmatched.length > 0) setFormError(unmatched.join(' '))
        const serverInvalidField = firstInvalidField(fieldErrors, FIELD_ORDER)
        if (serverInvalidField) fieldRefs.current[serverInvalidField]?.focus()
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

          <Field label="Name" htmlFor="register-name" error={getError('name')}>
            <input
              id="register-name"
              name="name"
              className={styles.input}
              autoComplete="name"
              value={values.name}
              onChange={handleChange}
              onBlur={handleBlur}
              ref={registerField('name')}
              aria-invalid={Boolean(getError('name'))}
              aria-describedby={getError('name') ? nameIds.errorId : undefined}
            />
          </Field>

          <Field label="Email" htmlFor="register-email" error={getError('email')}>
            <input
              id="register-email"
              name="email"
              className={styles.input}
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
              ref={registerField('email')}
              aria-invalid={Boolean(getError('email'))}
              aria-describedby={getError('email') ? emailIds.errorId : undefined}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="register-password"
            hint="At least 8 characters, with a letter and a number"
            error={getError('password')}
          >
            <input
              id="register-password"
              name="password"
              className={styles.input}
              type="password"
              autoComplete="new-password"
              value={values.password}
              onChange={handleChange}
              onBlur={handleBlur}
              ref={registerField('password')}
              aria-invalid={Boolean(getError('password'))}
              aria-describedby={
                getError('password') ? `${passwordIds.hintId} ${passwordIds.errorId}` : passwordIds.hintId
              }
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
