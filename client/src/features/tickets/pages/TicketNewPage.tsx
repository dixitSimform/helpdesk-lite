import { useNavigate } from 'react-router'
import { PageHeader } from '../../../shared/components'
import { useAuth } from '../../auth'
import { ticketsApi } from '../api/ticketsApi'
import { TicketForm } from '../components/TicketForm'
import type { TicketFormValues } from '../types'

// Day 9 – components: a page is just a component that a route renders
export default function TicketNewPage() {
  const navigate = useNavigate()
  const { state: auth } = useAuth()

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

  // Day 24 – CRUD "create": POST the form, then show the ticket the server made.
  // Day 26 – no try/catch here: if the POST fails, the error travels back to TicketForm, which shows it
  // (field errors under the fields, anything else in its banner) and keeps the user's values
  async function handleSubmit(values: TicketFormValues): Promise<void> {
    const ticket = await ticketsApi.create(values)
    // Day 20 – navigate with router state: `notice` travels with this one history entry, not in the URL.
    // The detail page reads it once to show "Ticket created"
    navigate(`/tickets/${ticket.id}`, { state: { notice: 'Ticket created' } })
  }

  return (
    <>
      <PageHeader title="New ticket" description="Log a customer's problem and assign it to an agent." />
      <TicketForm initialValues={initialValues} onSubmit={handleSubmit} submitLabel="Create ticket" />
    </>
  )
}
