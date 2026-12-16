import { useOutletContext } from 'react-router'
import type { TicketView } from '../types'

// Day 19 – outlet context: what TicketLayoutPage hands to whichever child route is showing in its <Outlet />
export interface TicketOutletContext {
  ticket: TicketView
}

// Day 8 – generic function: useOutletContext<T>() lets us say what the context holds. Doing it once here means
// every child page just calls useTicketOutlet() and gets a fully typed ticket
export function useTicketOutlet(): TicketOutletContext {
  return useOutletContext<TicketOutletContext>()
}
