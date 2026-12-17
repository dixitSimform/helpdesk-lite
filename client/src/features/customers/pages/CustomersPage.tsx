import { Card, EmptyState, ErrorState, PageHeader, Spinner } from '../../../shared/components'
import { pluralize } from '../../../shared/utils/format'
import { AddCustomerForm } from '../components/AddCustomerForm'
import { CustomerCard } from '../components/CustomerCard'
import { useCustomers } from '../hooks/useCustomers'
import styles from './CustomersPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function CustomersPage() {
  // Day 16 – custom hook: the fetching, cancelling and reloading live in useCustomers
  const { state, reload, addCustomer } = useCustomers()

  return (
    <>
      <PageHeader title="Customers" description="Everyone who has opened a ticket, and the form to add a new customer." />

      <div className={styles.layout}>
        <section aria-label="Customer list">
          {/* Day 12 – conditional rendering: exactly one branch of the union is drawn. TypeScript narrows `state` in each */}
          {state.status === 'loading' && <Spinner label="Loading customers…" />}

          {state.status === 'error' && <ErrorState message={state.message} onRetry={reload} />}

          {state.status === 'success' && state.data.length === 0 && (
            <EmptyState title="No customers yet" description="Add the first one with the form." />
          )}

          {state.status === 'success' && state.data.length > 0 && (
            <>
              <p className={styles.summary}>{pluralize(state.data.length, 'customer')}</p>
              <ul className={styles.list}>
                {/* Day 13 – map + key: the id is stable and unique, so a newly added customer slots in without redrawing the rest */}
                {state.data.map((customer) => (
                  <li key={customer.id}>
                    <CustomerCard customer={customer} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <Card title="Add a customer">
          {/* Day 8 – callback prop: when the form creates a customer, the page puts it in the list */}
          <AddCustomerForm onCreated={addCustomer} />
        </Card>
      </div>
    </>
  )
}
