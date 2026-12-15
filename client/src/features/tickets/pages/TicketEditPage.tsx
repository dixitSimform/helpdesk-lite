import { useParams } from 'react-router'
import { Card } from '../../../shared/components'

// Day 19 – child route: shown at /tickets/:ticketId/edit, in the same layout as the overview. Placeholder until Step 18
export default function TicketEditPage() {
  const { ticketId } = useParams()

  return <Card title="Edit">Edit form for ticket #{ticketId} (placeholder).</Card>
}
