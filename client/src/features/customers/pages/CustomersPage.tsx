import { Button, Card, EmptyState, ErrorState, PageHeader, Spinner } from '../../../shared/components'
import { pluralize } from '../../../shared/utils/format'
import { AddCustomerForm } from '../components/AddCustomerForm'
import { CustomerCard } from '../components/CustomerCard'
import { useCustomers } from '../hooks/useCustomers'
import styles from './CustomersPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function CustomersPage() {
  // Day 30 – cached server state: `customers` is the cached copy (instantly, when we have one), and the flags say what the
  // request is doing. Day 16 – custom hook: the caching and refetching live in useCustomers
  const { data: customers, error, isLoading, isFetching, refetch } = useCustomers()

  return (
    <>
      <PageHeader title="Customers" description="Everyone who has opened a ticket, and the form to add a new customer." />

      <div className={styles.layout}>
        <section aria-label="Customer list">
          {/* Day 30 – isLoading means "nothing to show yet", so only the very first visit gets a spinner */}
          {isLoading && <Spinner label="Loading customers…" />}

          {/* Day 12 – conditional rendering: an error only takes over the page when there is no cached list to show */}
          {!customers && error && <ErrorState message={error} onRetry={refetch} />}

          {customers && (
            <>
              <p className={styles.summary}>
                {pluralize(customers.length, 'customer')}
                {/* Day 30 – isFetching: a background refresh. The list stays on screen. The live region is always in the page,
                    so screen readers announce the text when it appears */}
                <span role="status" className={styles.updating}>
                  {isFetching ? 'Updating…' : ''}
                </span>
              </p>

              {/* A refresh failed, but the old list is still true enough to show */}
              {error && (
                <p role="alert" className={styles.refreshError}>
                  Couldn’t refresh the list: {error}{' '}
                  <Button variant="secondary" size="sm" onClick={refetch}>
                    Try again
                  </Button>
                </p>
              )}

              {customers.length === 0 ? (
                <EmptyState title="No customers yet" description="Add the first one with the form." />
              ) : (
                <ul className={styles.list}>
                  {/* Day 13 – map + key: the id is stable and unique, so a newly added customer slots in without redrawing the rest */}
                  {customers.map((customer) => (
                    <li key={customer.id}>
                      <CustomerCard customer={customer} />
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>

        <Card title="Add a customer">
          {/* Day 30 – the form no longer hands the new customer to this page: it marks the cached list stale, and the list refetches */}
          <AddCustomerForm />
        </Card>
      </div>
    </>
  )
}
