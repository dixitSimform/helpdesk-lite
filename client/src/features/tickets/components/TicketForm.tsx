import { useRef, useState } from 'react'
import type { ChangeEvent, FocusEvent, FormEvent } from 'react'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { selectSkipClientValidation, useUiStore } from '../../../stores/uiStore'
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from '../../../config/constants'
import { Button, ErrorState, Field, Spinner } from '../../../shared/components'
import { getFieldIds } from '../../../shared/utils/fieldIds'
import { firstInvalidField, splitServerErrors } from '../../../shared/utils/validation'
import type { FieldErrors } from '../../../shared/utils/validation'
import { useTicketFormOptions } from '../hooks/useTicketFormOptions'
import type { TicketFormValues } from '../types'
import { validateTicket } from '../utils/validateTicket'
import styles from './TicketForm.module.css'

type FieldName = keyof TicketFormValues
type FieldElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

// The fields in the order they appear on screen: "focus the first invalid field" walks this list
const FIELD_ORDER: readonly FieldName[] = [
  'subject',
  'description',
  'priority',
  'category',
  'customerId',
  'agentId',
  'dueDate',
]

interface TicketFormProps {
  initialValues: TicketFormValues
  // Day 8 – typing a callback prop: gets the values, returns a Promise. The form waits for it to know when saving is over.
  // It should reject when saving fails: the form then shows the error (field errors under the fields, anything else in the banner)
  onSubmit: (values: TicketFormValues) => Promise<void>
  submitLabel: string
}

// Day 10 – reusable component: the same form serves "new ticket" now and "edit ticket" later; only the props differ
export function TicketForm({ initialValues, onSubmit, submitLabel }: TicketFormProps) {
  // Day 13 – controlled inputs: ONE object holds every field, and each input shows its part of it
  // Day 11 – state: the initial value is only read on the first render, later changes to the prop are ignored
  const [values, setValues] = useState<TicketFormValues>(initialValues)
  const [isSaving, setIsSaving] = useState(false)
  // Day 26 – form state: which fields the user has already visited. An error only shows once its field is touched
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  // Day 26 – field errors from the server's 400. They are state, because they arrive after the request;
  // the client's own errors are NOT state: they are worked out from `values` on every render
  const [serverErrors, setServerErrors] = useState<FieldErrors<TicketFormValues>>({})
  // Day 26 – form error: a problem with the form as a whole (network, 500, a server error that matches no field)
  const [formError, setFormError] = useState<string | undefined>(undefined)
  // Day 15 – useRef: keeps a DOM element per field between renders, without causing a re-render, so we can call .focus()
  const fieldRefs = useRef<Partial<Record<FieldName, FieldElement | null>>>({})
  const { state: options, reload } = useTicketFormOptions()
  // Day 31 – selector: the form re-renders when this one flag changes, not when the store's other values do
  const skipClientValidation = useUiStore(selectSkipClientValidation)

  // Day 7 – derived state: nothing stores the client errors, so they can never be out of date with `values`
  // Dev only: "Skip client validation" turns the client's checks off so the server's own 400 can be seen
  function getClientErrors(current: TicketFormValues): FieldErrors<TicketFormValues> {
    return skipClientValidation ? {} : validateTicket(current)
  }
  const clientErrors = getClientErrors(values)

  // An error is shown when its field was touched (client rule) or when the server reported it
  function getError(name: FieldName): string | undefined {
    return (touched[name] ? clientErrors[name] : undefined) ?? serverErrors[name]
  }

  // Day 8 – typed event handler: ChangeEvent<...> is generic over the element, and one union covers all three control kinds
  // Day 14 – input events: every control's `name` matches a key of `values`, so one handler updates whichever field fired
  function handleChange(event: ChangeEvent<FieldElement>) {
    const { name, value } = event.target
    // Day 11 – updater function + computed key: copy the old values, then replace only the field that changed
    setValues((current) => ({ ...current, [name]: value }))
    // The server's message was about the old value, so editing the field clears it
    setServerErrors((current) => ({ ...current, [name]: undefined }))
  }

  // Day 26 – blur: leaving a field marks it touched, which is what makes its error appear
  function handleBlur(event: FocusEvent<FieldElement>) {
    const { name } = event.target
    setTouched((current) => ({ ...current, [name]: true }))
  }

  // Day 15 – callback ref: React calls it with the element when it mounts (and with null when it unmounts)
  function registerField(name: FieldName) {
    return (element: FieldElement | null) => {
      fieldRefs.current[name] = element
    }
  }

  function focusField(name: FieldName) {
    fieldRefs.current[name]?.focus()
  }

  // Every control gets the same wiring, so it lives in one place. The Field wrapper shows the message itself;
  // aria-invalid and aria-describedby let a screen reader announce that the control is invalid, and read the message
  function controlProps(name: FieldName, id: string) {
    const error = getError(name)
    return {
      id,
      name,
      value: values[name],
      onChange: handleChange,
      onBlur: handleBlur,
      ref: registerField(name),
      'aria-invalid': Boolean(error),
      'aria-describedby': error ? getFieldIds(id).errorId : undefined,
    }
  }

  // Day 14 – form submission: preventDefault stops the browser's own page-reloading submit
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(undefined)
    setServerErrors({})

    // Day 26 – a submit attempt counts as visiting every field, so all the errors show at once
    setTouched(Object.fromEntries(FIELD_ORDER.map((name) => [name, true])))

    // Day 15 – an invalid form is not sent: the cursor jumps to the first field that needs fixing
    const invalidField = firstInvalidField(getClientErrors(values), FIELD_ORDER)
    if (invalidField) {
      focusField(invalidField)
      return
    }

    setIsSaving(true)
    try {
      await onSubmit(values)
    } catch (err) {
      // Day 26 – the server validates too: a 400 carries `fieldErrors`, which go under their fields
      if (isApiError(err) && err.fieldErrors) {
        const { fieldErrors, unmatched } = splitServerErrors(err.fieldErrors, FIELD_ORDER)
        setServerErrors(fieldErrors)
        // A key that matches no field on this form would be invisible, so its message goes in the banner instead
        if (unmatched.length > 0) setFormError(unmatched.join(' '))
        const serverInvalidField = firstInvalidField(fieldErrors, FIELD_ORDER)
        if (serverInvalidField) focusField(serverInvalidField)
      } else {
        setFormError(getErrorMessage(err))
      }
    } finally {
      // Day 25 – disabled actions: the button is enabled again whether saving worked or failed. `values` is never reset,
      // so after a failure the user keeps everything they typed
      setIsSaving(false)
    }
  }

  if (options.status === 'loading') return <Spinner label="Loading form…" />
  if (options.status === 'error') return <ErrorState message={options.message} onRetry={reload} />

  const { customers, agents } = options.data

  return (
    // Day 14 – noValidate: our own checks show the messages, not the browser's pop-ups
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        // Day 9 – accessibility: role="alert" makes a screen reader announce the banner when it appears
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <Field label="Subject" htmlFor="ticket-subject" error={getError('subject')}>
        <input {...controlProps('subject', 'ticket-subject')} className={styles.input} />
      </Field>

      <Field label="Description" htmlFor="ticket-description" error={getError('description')}>
        <textarea {...controlProps('description', 'ticket-description')} className={styles.textarea} />
      </Field>

      <div className={styles.row}>
        <Field label="Priority" htmlFor="ticket-priority" error={getError('priority')}>
          <select {...controlProps('priority', 'ticket-priority')} className={styles.select}>
            {/* Day 13 – map + key: the option value is unique within the list */}
            {TICKET_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Category" htmlFor="ticket-category" error={getError('category')}>
          <select {...controlProps('category', 'ticket-category')} className={styles.select}>
            {TICKET_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className={styles.row}>
        <Field label="Customer" htmlFor="ticket-customer" error={getError('customerId')}>
          <select {...controlProps('customerId', 'ticket-customer')} className={styles.select}>
            {/* An option's value is always a string, which is why customerId is a string in the form's state */}
            <option value="">Select a customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={String(customer.id)}>
                {customer.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Agent" htmlFor="ticket-agent" error={getError('agentId')}>
          <select {...controlProps('agentId', 'ticket-agent')} className={styles.select}>
            <option value="">Unassigned</option>
            {agents.map((agent) => (
              <option key={agent.id} value={String(agent.id)}>
                {agent.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Due date (optional)" htmlFor="ticket-due-date" error={getError('dueDate')}>
        {/* type="date" gives "YYYY-MM-DD" (or "" when empty), the format the API accepts */}
        <input {...controlProps('dueDate', 'ticket-due-date')} type="date" className={styles.input} />
      </Field>

      <div className={styles.actions}>
        {/* Day 25 – disabled action: while the request runs the button can't be clicked again, so no duplicate tickets */}
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
