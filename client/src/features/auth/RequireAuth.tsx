import { Navigate, Outlet, useLocation } from 'react-router'
import { Spinner } from '../../shared/components'
import { useAuth } from './AuthContext'

// Day 19 – protected routes: a layout route that renders its children (<Outlet />) only for a signed-in user
export function RequireAuth() {
  const { state } = useAuth()
  const location = useLocation()

  // Without this state a reload would flash the login page before /auth/me answers
  if (state.status === 'checking') {
    return <Spinner label="Checking your session…" />
  }

  if (state.status === 'signedOut') {
    // Day 20 – redirect with state: LoginPage reads `from` to send the user back; `replace` keeps /tickets out of the history
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
