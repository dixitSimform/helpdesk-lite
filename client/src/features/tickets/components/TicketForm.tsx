import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from '../../../config/constants'
import { Button, ErrorState, Field, Spinner } from '../../../shared/components'
import { useTicketFormOptions } from '../hooks/useTicketFormOptions'
import type { TicketFormValues } from '../types'
import styles from './TicketForm.module.css'

interface TicketFormProps {
  initialValues: TicketFormValues
  // Day 8 – typing a callback prop: gets the values, returns a Promise. The form waits for it to know when saving is over
  onSubmit: (values: TicketFormValues) => Promise<void>
  submitLabel: string
}

// Day 10 – reusable component: the same form serves "new ticket" now and "edit ticket" later; only the props differ
export function TicketForm({ initialValues, onSubmit, submitLabel }: TicketFormProps) {
  // Day 13 – controlled inputs: ONE object holds every field, and each input shows its part of it
  // Day 11 – state: the initial value is only read on the first render, later changes to the prop are ignored
  const [values, setValues] = useState<TicketFormValues>(initialValues)
  const [isSaving, setIsSaving] = useState(false)
  const { state: options, reload } = useTicketFormOptions()

  // Day 8 – typed event handler: ChangeEvent<...> is generic over the element, and one union covers all three control kinds
  // Day 14 – input events: every control's `name` matches a key of `values`, so one handler updates whichever field fired
  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target
    // Day 11 – updater function + computed key: copy the old values, then replace only the field that changed
    setValues((current) => ({ ...current, [name]: value }))
  }

  // Day 14 – form submission: preventDefault stops the browser's own page-reloading submit
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    try {
      await onSubmit(values)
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
    <form className={styles.form} onSubmit={handleSubmit}>
      <Field label="Subject" htmlFor="ticket-subject">
        <input
          id="ticket-subject"
          name="subject"
          className={styles.input}
          value={values.subject}
          onChange={handleChange}
        />
      </Field>

      <Field label="Description" htmlFor="ticket-description">
        <textarea
          id="ticket-description"
          name="description"
          className={styles.textarea}
          value={values.description}
          onChange={handleChange}
        />
      </Field>

      <div className={styles.row}>
        <Field label="Priority" htmlFor="ticket-priority">
          <select
            id="ticket-priority"
            name="priority"
            className={styles.select}
            value={values.priority}
            onChange={handleChange}
          >
            {/* Day 13 – map + key: the option value is unique within the list */}
            {TICKET_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Category" htmlFor="ticket-category">
          <select
            id="ticket-category"
            name="category"
            className={styles.select}
            value={values.category}
            onChange={handleChange}
          >
            {TICKET_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className={styles.row}>
        <Field label="Customer" htmlFor="ticket-customer">
          <select
            id="ticket-customer"
            name="customerId"
            className={styles.select}
            value={values.customerId}
            onChange={handleChange}
          >
            {/* An option's value is always a string, which is why customerId is a string in the form's state */}
            <option value="">Select a customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={String(customer.id)}>
                {customer.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Agent" htmlFor="ticket-agent">
          <select id="ticket-agent" name="agentId" className={styles.select} value={values.agentId} onChange={handleChange}>
            <option value="">Unassigned</option>
            {agents.map((agent) => (
              <option key={agent.id} value={String(agent.id)}>
                {agent.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Due date (optional)" htmlFor="ticket-due-date">
        {/* type="date" gives "YYYY-MM-DD" (or "" when empty), the format the API accepts */}
        <input
          id="ticket-due-date"
          name="dueDate"
          type="date"
          className={styles.input}
          value={values.dueDate}
          onChange={handleChange}
        />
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
