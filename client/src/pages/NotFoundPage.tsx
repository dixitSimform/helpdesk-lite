import { Link } from 'react-router'
import { EmptyState } from '../shared/components'

// Day 20 – 404: the `*` route matches any path no other route did
export default function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="That address doesn't match any page."
      action={<Link to="/">Back to the dashboard</Link>}
    />
  )
}
