import { Link, NavLink, Outlet } from 'react-router'
import styles from './AppLayout.module.css'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/tickets', label: 'Tickets', end: false },
  { to: '/customers', label: 'Customers', end: false },
  { to: '/settings', label: 'Settings', end: false },
]

// Day 19 – layout route: the header is drawn once; <Outlet /> is where the current page appears
export function AppLayout() {
  return (
    <>
      <header className={styles.header}>
        {/* Day 20 – Link: client-side navigation, no full page reload */}
        <Link to="/" className={styles.brand}>
          HelpDesk Lite
        </Link>
        <nav aria-label="Main">
          <ul className={styles.nav}>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                {/* Day 20 – NavLink: like Link, but it knows if it's active (and sets aria-current="page").
                    `end` on "/" stops Dashboard being active on every page */}
                <NavLink to={item.to} end={item.end} className={({ isActive }) => (isActive ? styles.linkActive : styles.link)}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </>
  )
}
