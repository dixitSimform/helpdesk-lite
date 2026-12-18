import { useNavigate } from 'react-router'
import { PageHeader } from '../../../shared/components'
import { useAuth } from '../../auth'
import { useToast } from '../../ui'
import { TicketForm } from '../components/TicketForm'
import { useCreateTicket } from '../hooks/ticketMutations'
import type { TicketFormValues } from '../types'

// Day 9 – components: a page is just a component that a route renders
export default function TicketNewPage() {
  const navigate = useNavigate()
  const { state: auth } = useAuth()
  // Day 29 – Context consumer: the toast belongs to the app, not to this page, so it survives the redirect below
  const { showToast } = useToast()
  // Day 31 – the mutation puts the new ticket in the cache and invalidates the lists and the dashboard
  const createTicket = useCreateTicket()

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
    const ticket = await createTicket.mutateAsync(values)
    // Day 25 – success feedback: a toast, shown from the page that is about to be left
    showToast('Ticket created')
    navigate(`/tickets/${ticket.id}`)
  }

  return (
    <>
      <PageHeader title="New ticket" description="Log a customer's problem and assign it to an agent." />
      <TicketForm initialValues={initialValues} onSubmit={handleSubmit} submitLabel="Create ticket" />
    </>
  )
}
