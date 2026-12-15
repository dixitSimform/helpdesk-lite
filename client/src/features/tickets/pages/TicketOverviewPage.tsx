import { useParams } from 'react-router'
import { Card } from '../../../shared/components'

// Day 19 – index route: shown at /tickets/:ticketId itself, inside TicketLayoutPage's <Outlet />. Placeholder until Step 15
export default function TicketOverviewPage() {
  const { ticketId } = useParams()

  return <Card title="Overview">Overview of ticket #{ticketId} (placeholder).</Card>
}
