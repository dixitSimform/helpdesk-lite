import { Link } from 'react-router'
import { pluralize } from '../../../shared/utils/format'
import type { Customer } from '../types'
import styles from './CustomerCard.module.css'

interface CustomerCardProps {
  customer: Customer
}

// Day 10 – composition: one row of the customers list
export function CustomerCard({ customer }: CustomerCardProps) {
  return (
    <article className={styles.card}>
      {/* Day 19 – Link to a dynamic path: /customers/3 opens the detail route */}
      <h2 className={styles.name}>
        <Link to={`/customers/${customer.id}`}>{customer.name}</Link>
      </h2>
      <p className={styles.meta}>
        <span>{customer.email}</span>
        {/* Day 2 – `??`-style fallback: company is null when it was left empty */}
        <span>{customer.company ?? 'No company'}</span>
        <span>{pluralize(customer.ticketCount, 'ticket')}</span>
      </p>
    </article>
  )
}
