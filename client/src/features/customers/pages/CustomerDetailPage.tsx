import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { getErrorMessage } from '../../../api/errors'
import { EmptyState, ErrorState, PageHeader, Pagination, Spinner } from '../../../shared/components'
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle'
import { formatDate, pluralize } from '../../../shared/utils/format'
import { TicketCard, useTicketsQuery } from '../../tickets'
import { useCustomer } from '../hooks/useCustomer'
import { parseCustomerId } from '../utils/customerUtils'
import styles from './CustomerDetailPage.module.css'

const TICKETS_PER_PAGE = 5

// Day 19 – dynamic route: `:customerId` in the path is read with useParams (always a string). Day 22 – parsed to a number the API can use
export default function CustomerDetailPage() {
  const { customerId } = useParams()
  const id = parseCustomerId(customerId)

  const { state, reload } = useCustomer(id)

  // Day 15 – the title is a side effect, so it lives in a hook with cleanup. It must run before any early return below
  useDocumentTitle(state.status === 'success' ? state.data.name : undefined)

  if (state.status === 'loading') return <Spinner label="Loading customer…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={reload} />
  if (state.status === 'not-found') {
    return (
      <EmptyState
        title="Customer not found"
        description="This customer doesn't exist, or the address is wrong."
        action={<Link to="/customers">Back to all customers</Link>}
      />
    )
  }

  const customer = state.data

  return (
    <>
      <PageHeader title={customer.name} description={customer.company ?? 'No company'} />

      <dl className={styles.meta}>
        <div>
          <dt>Email</dt>
          <dd>{customer.email}</dd>
        </div>
        <div>
          <dt>Customer since</dt>
          <dd>{formatDate(customer.createdAt)}</dd>
        </div>
        <div>
          <dt>Tickets</dt>
          <dd>{customer.ticketCount}</dd>
        </div>
      </dl>

      {/* Day 16 – Rules of Hooks: useTicketsQuery can't be called after the early returns above, and with an undefined id
          it would load EVERY ticket. A child component only exists once we have a real customer, so the hook is safe there */}
      <CustomerTickets customerId={customer.id} />
    </>
  )
}

interface CustomerTicketsProps {
  customerId: number
}

function CustomerTickets({ customerId }: CustomerTicketsProps) {
  const [page, setPage] = useState(1)
  // Day 22 – query param: GET /tickets?customerId=3. The same hook as the ticket list, only with a different filter
  const { data, error, isPending, refetch } = useTicketsQuery({ customerId, page, pageSize: TICKETS_PER_PAGE })

  return (
    <section aria-labelledby="customer-tickets-heading">
      <h2 id="customer-tickets-heading" className={styles.heading}>
        Tickets
      </h2>

      {isPending && <Spinner label="Loading tickets…" />}
      {!isPending && !data && <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />}

      {data && data.items.length === 0 && (
        <EmptyState title="No tickets" description="This customer hasn't opened a ticket yet." />
      )}

      {data && data.items.length > 0 && (
        <>
          <p className={styles.summary}>{pluralize(data.total, 'ticket')}</p>
          <ul className={styles.list}>
            {/* Day 10 – reuse: the same TicketCard as the ticket list. Day 13 – the ticket id is the key */}
            {data.items.map((ticket) => (
              <li key={ticket.id}>
                <TicketCard ticket={ticket} />
              </li>
            ))}
          </ul>
          <Pagination page={page} total={data.total} pageSize={TICKETS_PER_PAGE} onPageChange={setPage} />
        </>
      )}
    </section>
  )
}
