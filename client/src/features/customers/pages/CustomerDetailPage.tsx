import { useParams } from 'react-router'
import { PageHeader } from '../../../shared/components'

// Day 19 – dynamic route: `:customerId` in the path is read with useParams (always a string). Placeholder until Step 20
export default function CustomerDetailPage() {
  const { customerId } = useParams()

  return <PageHeader title={`Customer #${customerId}`} description="Placeholder page." />
}
