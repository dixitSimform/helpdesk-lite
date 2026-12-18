import { useNavigate } from 'react-router'
import { Card } from '../../../shared/components'
import { toFormValues } from '../api/mappers'
import { TicketForm } from '../components/TicketForm'
import { useToast } from '../../ui'
import { useReplaceTicket } from '../hooks/ticketMutations'
import { useTicketOutlet } from '../hooks/useTicketOutlet'
import type { TicketFormValues } from '../types'

// Day 19 – child route: shown at /tickets/:ticketId/edit, in the same layout as the overview
export default function TicketEditPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  // Day 19 – the ticket comes from the layout's outlet context
  const { ticket } = useTicketOutlet()
  // Day 31 – the mutation updates the cache (the header follows by itself) and invalidates the lists and the dashboard
  const replaceTicket = useReplaceTicket()

  // Day 1 – spread (inside the mapper): the form starts from a copy of the ticket's values; the ticket itself is never changed
  const initialValues = toFormValues(ticket)

  // Day 24 – CRUD "update" with PUT: the whole ticket is sent. The form has no status field, so the current one is added.
  // Day 26 – no try/catch: a failed PUT rejects, and TicketForm shows the error and keeps the user's values
  async function handleSubmit(values: TicketFormValues): Promise<void> {
    await replaceTicket.mutateAsync({ id: ticket.id, values: { ...values, status: ticket.status } })
    // Day 25 – success feedback: a toast (Day 29 – from ToastContext), then back to the overview
    showToast('Ticket updated')
    navigate(`/tickets/${ticket.id}`)
  }

  return (
    <Card title="Edit">
      <TicketForm initialValues={initialValues} onSubmit={handleSubmit} submitLabel="Save changes" />
    </Card>
  )
}
