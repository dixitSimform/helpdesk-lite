import type { AsyncState } from '../../../shared/types'
import { useAgents } from '../../agents/hooks/useAgents'
import type { Agent } from '../../agents/types'
import { useCustomers } from '../../customers/hooks/useCustomers'
import type { Customer } from '../../customers/types'

export interface TicketFormOptions {
  customers: Customer[]
  agents: Agent[]
}

// Day 16 – custom hook: what the form's customer and agent selects need. Both lists come from the query cache (Day 30), so
// opening the form after visiting Customers shows them at once, and the two share their copy with every other screen
export function useTicketFormOptions(): { state: AsyncState<TicketFormOptions>; reload: () => void } {
  const customers = useCustomers()
  const agents = useAgents()

  // Day 18 – the state is derived from the two queries, never stored. Success needs BOTH lists. A failed refresh doesn't
  // matter while an old copy exists, so an error only counts for a list we have nothing to show for
  let state: AsyncState<TicketFormOptions>
  if (customers.data && agents.data) {
    state = { status: 'success', data: { customers: customers.data, agents: agents.data } }
  } else {
    const error = (!customers.data && customers.error) || (!agents.data && agents.error)
    state = error ? { status: 'error', message: error } : { status: 'loading' }
  }

  // Day 30 – refetch: "Try again" asks both queries again
  function reload() {
    customers.refetch()
    agents.refetch()
  }

  return { state, reload }
}
