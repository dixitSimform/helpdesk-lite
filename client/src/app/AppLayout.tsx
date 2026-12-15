import { Link, NavLink, Outlet } from 'react-router'
import { Badge, Button } from '../shared/components'
import { useAuth } from '../features/auth'
import { DevPanel } from './DevPanel'
import styles from './AppLayout.module.css'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/tickets', label: 'Tickets', end: false },
  { to: '/customers', label: 'Customers', end: false },
  { to: '/settings', label: 'Settings', end: false },
]

// Day 19 – layout route: the header is drawn once; <Outlet /> is where the current page appears
export function AppLayout() {
  const { state, logout } = useAuth()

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
        {/* Day 29 – Context consumer: the header reads the signed-in user without any props.
            Day 11 – conditional rendering: RequireAuth guarantees 'signedIn', but TypeScript needs the check to reach `user` */}
        {state.status === 'signedIn' && (
          <div className={styles.user}>
            <span>{state.user.name}</span>
            <Badge tone={state.user.role === 'admin' ? 'info' : 'neutral'}>{state.user.role}</Badge>
            <Button variant="secondary" size="sm" onClick={logout}>
              Sign out
            </Button>
          </div>
        )}
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        {/* Day 12 – conditional rendering: Vite replaces import.meta.env.DEV with false in production builds, so the panel is dropped */}
        {import.meta.env.DEV && <DevPanel />}
      </footer>
    </>
  )
}
