import { useState } from 'react'
import { useNavigate } from 'react-router'
import { getErrorMessage } from '../../../api/errors'
import { ErrorState, PageHeader } from '../../../shared/components'
import { useAuth } from '../../auth'
import { ticketsApi } from '../api/ticketsApi'
import { TicketForm } from '../components/TicketForm'
import type { TicketFormValues } from '../types'
import styles from './TicketNewPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function TicketNewPage() {
  const navigate = useNavigate()
  const { state: auth } = useAuth()
  const [submitError, setSubmitError] = useState<string | undefined>(undefined)

  // Day 29 – Context: the form starts with the signed-in agent as the assignee (the page is behind RequireAuth)
  const initialValues: TicketFormValues = {
    subject: '',
    description: '',
    priority: 'medium',
    category: 'other',
    customerId: '',
    agentId: auth.status === 'signedIn' ? String(auth.user.id) : '',
    dueDate: '',
  }

  // Day 24 – CRUD "create": POST the form, then show the ticket the server made
  async function handleSubmit(values: TicketFormValues): Promise<void> {
    setSubmitError(undefined)
    try {
      const ticket = await ticketsApi.create(values)
      // Day 20 – navigate with router state: `created` travels with this one history entry, not in the URL.
      // The detail page reads it once to show "Ticket created"
      navigate(`/tickets/${ticket.id}`, { state: { created: true } })
    } catch (err) {
      // Day 25 – error state: show the message above the form. The form keeps its values, so nothing is retyped
      setSubmitError(getErrorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="New ticket" description="Log a customer's problem and assign it to an agent." />
      {submitError && (
        <div className={styles.error}>
          <ErrorState message={submitError} />
        </div>
      )}
      <TicketForm initialValues={initialValues} onSubmit={handleSubmit} submitLabel="Create ticket" />
    </>
  )
}
