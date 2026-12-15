import { BrowserRouter, Route, Routes } from 'react-router'
import { RequireAuth } from '../features/auth'
import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'
import CustomerDetailPage from '../features/customers/pages/CustomerDetailPage'
import CustomersPage from '../features/customers/pages/CustomersPage'
import DashboardPage from '../features/dashboard/pages/DashboardPage'
import TicketEditPage from '../features/tickets/pages/TicketEditPage'
import TicketLayoutPage from '../features/tickets/pages/TicketLayoutPage'
import TicketListPage from '../features/tickets/pages/TicketListPage'
import TicketNewPage from '../features/tickets/pages/TicketNewPage'
import TicketOverviewPage from '../features/tickets/pages/TicketOverviewPage'
import NotFoundPage from '../pages/NotFoundPage'
import SettingsPage from '../pages/SettingsPage'
import { AppLayout } from './AppLayout'

export function AppRoutes() {
  return (
    // Day 19 – routing: BrowserRouter keeps the UI in sync with the URL (History API); Routes picks the best matching Route
    <BrowserRouter>
      <Routes>
        {/* Public pages, outside the layout and outside RequireAuth */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Day 19 – a Route with no path is a layout route: it wraps its children and renders them in its <Outlet />.
            RequireAuth is one around everything else, so each page below is protected without repeating the check */}
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="tickets" element={<TicketListPage />} />
            {/* "new" is a fixed path, so it wins over ":ticketId" (React Router ranks static segments higher) */}
            <Route path="tickets/new" element={<TicketNewPage />} />
            <Route path="tickets/:ticketId" element={<TicketLayoutPage />}>
              <Route index element={<TicketOverviewPage />} />
              <Route path="edit" element={<TicketEditPage />} />
            </Route>
            <Route path="customers" element={<CustomersPage />} />
            <Route path="customers/:customerId" element={<CustomerDetailPage />} />
            <Route path="settings" element={<SettingsPage />} />
            {/* Day 20 – 404: "*" matches anything the routes above didn't; inside the layout so the nav stays visible */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
