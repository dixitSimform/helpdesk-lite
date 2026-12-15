import { NavLink, Outlet, useParams } from 'react-router'
import { PageHeader } from '../../../shared/components'
import styles from './TicketLayoutPage.module.css'

// Day 19 – nested routes: this is a layout route. It draws the header and tabs once, <Outlet /> draws the matching child
export default function TicketLayoutPage() {
  const { ticketId } = useParams()

  return (
    <>
      <PageHeader title={`Ticket #${ticketId}`} description="Placeholder header. Step 15 fills it with the real ticket." />
      <nav aria-label="Ticket sections" className={styles.tabs}>
        {/* Day 20 – `end`: without it the Overview tab (/tickets/5) would also be "active" on /tickets/5/edit */}
        <NavLink to={`/tickets/${ticketId}`} end className={({ isActive }) => (isActive ? styles.tabActive : styles.tab)}>
          Overview
        </NavLink>
        <NavLink to={`/tickets/${ticketId}/edit`} className={({ isActive }) => (isActive ? styles.tabActive : styles.tab)}>
          Edit
        </NavLink>
      </nav>
      <Outlet />
    </>
  )
}
