import { useRef, useState } from 'react'
import type { ChangeEvent, FocusEvent, FormEvent } from 'react'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { queryCache } from '../../../api/queryCache'
import { Button, Field } from '../../../shared/components'
import type { SubmitState } from '../../../shared/types'
import { getFieldIds } from '../../../shared/utils/fieldIds'
import { firstInvalidField, splitServerErrors } from '../../../shared/utils/validation'
import type { FieldErrors } from '../../../shared/utils/validation'
import { useToast } from '../../ui'
import { customersApi } from '../api/customersApi'
import { CUSTOMERS_KEY } from '../hooks/useCustomers'
import { useEmailAvailability } from '../hooks/useEmailAvailability'
import type { EmailCheckStatus } from '../hooks/useEmailAvailability'
import { validateCustomer } from '../utils/validateCustomer'
import type { CustomerFormValues } from '../utils/validateCustomer'
import styles from './AddCustomerForm.module.css'

type FieldName = keyof CustomerFormValues

// The fields in screen order: "focus the first invalid field" walks this list
const FIELD_ORDER: readonly FieldName[] = ['name', 'email', 'company']

const EMPTY_VALUES: CustomerFormValues = { name: '', email: '', company: '' }
const EMAIL_STATUS_ID = 'customer-email-status'

// The short text under the email box for each state of the check ('taken' is shown as the field's error instead)
function describeEmailStatus(status: EmailCheckStatus): string {
  if (status === 'checking') return 'Checking…'
  if (status === 'available') return '✓ Available'
  if (status === 'error') return "Couldn't check this email. The server will check again when you save."
  return ''
}

export function AddCustomerForm() {
  // Day 13 – controlled inputs: one object holds every field
  const [values, setValues] = useState<CustomerFormValues>(EMPTY_VALUES)
  // Day 26 – form state: which fields the user has already visited. A client error only shows once its field is touched
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  // Day 26 – field errors from the server (a 400 or a 409). They arrive after the request, so they are state
  const [serverErrors, setServerErrors] = useState<FieldErrors<CustomerFormValues>>({})
  // Day 27 – ONE state value says where the submission is
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' })
  // Day 29 – Context consumer: the success message is a toast
  const { showToast } = useToast()
  // Day 15 – useRef: a handle on each input so an invalid submit can move the focus to the first bad one
  const inputRefs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({})

  // Day 16 – custom hook: the form only reads the status, the debounce and abort logic is inside the hook
  const emailStatus = useEmailAvailability(values.email)

  // Day 7 – derived state: the client errors are worked out from `values` on every render, never stored
  const clientErrors = validateCustomer(values)
  const isSubmitting = submitState.status === 'submitting'
  // Day 27 – submit is blocked while the answer is unknown (checking) or known to be bad (taken)
  const isEmailBlocking = emailStatus === 'checking' || emailStatus === 'taken'

  function getError(name: FieldName): string | undefined {
    const clientError = touched[name] ? clientErrors[name] : undefined
    const takenError = name === 'email' && emailStatus === 'taken' ? 'This email is already used' : undefined
    return clientError ?? serverErrors[name] ?? takenError
  }

  // Day 14 – input events: every input's `name` matches a key of `values`, so one handler serves all three
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target
    // Day 11 – updater function + computed key: copy the old values, replace only the field that changed
    setValues((current) => ({ ...current, [name]: value }))
    // A server message was about the old value, so editing the field clears it
    setServerErrors((current) => ({ ...current, [name]: undefined }))
    if (submitState.status !== 'submitting') setSubmitState({ status: 'idle' })
  }

  // Day 14 – blur: leaving a field marks it as visited, which lets its error show
  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    const { name } = event.target
    setTouched((current) => ({ ...current, [name]: true }))
  }

  // Day 14 – form submission: preventDefault stops the browser's own page-reloading submit
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Day 27 – no double submits, and no submit while the email check is unfinished or says "taken"
    if (isSubmitting || isEmailBlocking) return

    // A submit attempt counts as visiting every field
    setTouched({ name: true, email: true, company: true })
    const invalid = firstInvalidField(clientErrors, FIELD_ORDER)
    if (invalid) {
      inputRefs.current[invalid]?.focus()
      return
    }

    setSubmitState({ status: 'submitting' })
    const company = values.company.trim()
    try {
      await customersApi.create({
        name: values.name.trim(),
        email: values.email.trim(),
        // Day 5 – optional property: an empty company is left out of the request instead of sent as ""
        ...(company ? { company } : {}),
      })
      // Day 30 – mutation: the cached customer list is now out of date. Invalidating marks it stale, and the list on the page
      // refetches (showing "Updating…"). The same goes for any other screen that shows customers, the next time it opens
      queryCache.invalidate(CUSTOMERS_KEY)
      setValues(EMPTY_VALUES)
      setTouched({})
      setServerErrors({})
      // Day 25 – success feedback: the toast says "added" (and disappears by itself), so the form is simply ready again
      showToast('Customer added')
      setSubmitState({ status: 'idle' })
    } catch (err) {
      // Day 22 – 409 Conflict: the check said "Available", but someone took the email before we sent the form.
      // The server's fieldErrors say which field is wrong, so the message appears under that field
      if (isApiError(err) && err.fieldErrors) {
        const { fieldErrors, unmatched } = splitServerErrors(err.fieldErrors, FIELD_ORDER)
        setServerErrors(fieldErrors)
        const invalidField = firstInvalidField(fieldErrors, FIELD_ORDER)
        if (invalidField) inputRefs.current[invalidField]?.focus()
        setSubmitState(unmatched.length > 0 ? { status: 'error', message: unmatched.join(' ') } : { status: 'idle' })
        return
      }
      setSubmitState({ status: 'error', message: getErrorMessage(err) })
    }
  }

  // Day 8 – typing a handler: the callback form lets one function build a `ref` for any field
  function registerRef(name: FieldName) {
    return (element: HTMLInputElement | null) => {
      inputRefs.current[name] = element
    }
  }

  function describedBy(name: FieldName, extraId?: string): string | undefined {
    const ids = [extraId, getError(name) ? getFieldIds(`customer-${name}`).errorId : undefined].filter(Boolean)
    return ids.length > 0 ? ids.join(' ') : undefined
  }

  const emailStatusText = describeEmailStatus(emailStatus)

  return (
    // Day 14 – noValidate: our own checks show the messages, not the browser's pop-ups
    <form className={styles.form} onSubmit={(event) => void handleSubmit(event)} noValidate aria-label="Add a customer">
      <Field label="Name" htmlFor="customer-name" error={getError('name')}>
        <input
          id="customer-name"
          name="name"
          ref={registerRef('name')}
          className={styles.input}
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
          autoComplete="off"
          aria-invalid={Boolean(getError('name'))}
          aria-describedby={describedBy('name')}
        />
      </Field>

      <Field label="Email" htmlFor="customer-email" error={getError('email')}>
        <input
          id="customer-email"
          name="email"
          type="email"
          ref={registerRef('email')}
          className={styles.input}
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          autoComplete="off"
          aria-invalid={Boolean(getError('email'))}
          aria-describedby={describedBy('email', emailStatusText ? EMAIL_STATUS_ID : undefined)}
        />
        {/* Day 27 – the check's result in words. role="status" makes a screen reader announce it without moving the focus */}
        <p
          id={EMAIL_STATUS_ID}
          role="status"
          className={emailStatus === 'available' ? styles.statusOk : styles.status}
        >
          {emailStatusText}
        </p>
      </Field>

      <Field label="Company (optional)" htmlFor="customer-company" error={getError('company')}>
        <input
          id="customer-company"
          name="company"
          ref={registerRef('company')}
          className={styles.input}
          value={values.company}
          onChange={handleChange}
          onBlur={handleBlur}
          autoComplete="off"
          aria-invalid={Boolean(getError('company'))}
          aria-describedby={describedBy('company')}
        />
      </Field>

      {/* Day 25 – disabled action: no clicking while sending, while the email is being checked, or when it is taken */}
      <Button type="submit" disabled={isSubmitting || isEmailBlocking}>
        {isSubmitting ? 'Adding…' : 'Add customer'}
      </Button>

      {submitState.status === 'error' && (
        <p role="alert" className={styles.error}>
          {submitState.message}
        </p>
      )}
    </form>
  )
}
