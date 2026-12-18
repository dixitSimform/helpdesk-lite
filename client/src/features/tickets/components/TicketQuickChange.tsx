import { useState } from 'react'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { STATUS_LABELS, TICKET_STATUSES } from '../../../config/constants'
import { Field, Select } from '../../../shared/components'
import { useAgents } from '../../agents/hooks/useAgents'
import { useToast } from '../../ui'
import { usePatchTicket } from '../hooks/ticketMutations'
import type { TicketStatus, TicketView } from '../types'
import styles from './TicketControls.module.css'

interface TicketQuickChangeProps {
  ticket: TicketView
}

// What the two selects show. `agentId` is a string because an <option> value is always a string ('' = Unassigned)
interface Selection {
  status: TicketStatus
  agentId: string
}

function toAgentValue(agentId: number | null): string {
  return agentId === null ? '' : String(agentId)
}

// A 400 carries one message per field ("Urgent tickets must be assigned to an agent"): show those instead of "Validation failed"
function describeError(err: unknown): string {
  if (isApiError(err) && err.fieldErrors) return Object.values(err.fieldErrors).join(' ')
  return getErrorMessage(err)
}

export function TicketQuickChange({ ticket }: TicketQuickChangeProps) {
  // Day 31 – the PATCH is a mutation. It knows whether it is running (isPending) and what it was called with (variables), so
  // the "which pick is waiting for the server" state that Step 21 kept by hand is now read from it
  const patchTicket = usePatchTicket()
  const [error, setError] = useState<string | undefined>(undefined)
  // Day 30 – the agent list is cached server state: shared with the other screens and shown at once when already loaded
  const { data: agents, error: agentsError } = useAgents()
  // Day 29 – Context consumer: a failed status change is reported with a toast
  const { showToast } = useToast()

  // Day 28 – derived state: the selects show the ticket itself. A change of STATUS is already on the ticket (usePatchTicket wrote
  // it into the cache before the request went out). A change of AGENT is not optimistic, so while it is saving the select
  // shows the pick from the mutation's variables. Nothing is copied into state, so a failed save needs no "undo" here
  const pendingAgentId = patchTicket.isPending ? patchTicket.variables.changes.agentId : undefined
  const selection: Selection = {
    status: ticket.status,
    agentId: pendingAgentId === undefined ? toAgentValue(ticket.agentId) : toAgentValue(pendingAgentId),
  }
  const isSaving = patchTicket.isPending
  // Day 18 – derived: a failed agent list only matters while there is no copy to show
  const shownError = error ?? (agents === undefined && agentsError ? `Could not load agents: ${agentsError}` : undefined)

  // Day 30 – the optimistic update itself (and the rollback) lives in usePatchTicket, with the notes on when it is appropriate.
  // This component only decides how a failure is shown. Day 24 – CRUD "update" with PATCH: `changes` holds only the field that changed
  function handleStatusChange(status: TicketStatus | undefined) {
    if (status === undefined || status === ticket.status) return
    setError(undefined)
    patchTicket.mutate(
      { id: ticket.id, changes: { status } },
      // By the time this runs the hook has already put the old status back
      { onError: (err) => showToast(`Status not changed: ${describeError(err)}`, 'error') },
    )
  }

  function handleAgentChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const agentId = event.target.value
    if (agentId === selection.agentId) return
    setError(undefined)
    patchTicket.mutate(
      { id: ticket.id, changes: { agentId: agentId === '' ? null : Number(agentId) } },
      { onError: (err) => setError(describeError(err)) },
    )
  }

  return (
    <div className={styles.quick}>
      {/* The shared Select has no `disabled` prop, so this is how it gets locked.
          Day 25 – a disabled <fieldset> disables every control inside it, so both selects lock while saving */}
      <fieldset className={styles.row} disabled={isSaving}>
        <legend className={styles.legend}>Quick change</legend>
        <Field label="Status" htmlFor="quick-status">
          <Select
            id="quick-status"
            value={selection.status}
            options={TICKET_STATUSES}
            labels={STATUS_LABELS}
            onChange={handleStatusChange}
          />
        </Field>
        <Field label="Agent" htmlFor="quick-agent">
          <select
            id="quick-agent"
            className={styles.select}
            value={selection.agentId}
            onChange={handleAgentChange}
            disabled={agents === undefined}
          >
            <option value="">Unassigned</option>
            {agents?.map((agent) => (
              <option key={agent.id} value={String(agent.id)}>
                {agent.name}
              </option>
            ))}
          </select>
        </Field>
        {isSaving && <span className={styles.saving}>Saving…</span>}
      </fieldset>
      {shownError && (
        <p role="alert" className={styles.error}>
          {shownError}
        </p>
      )}
    </div>
  )
}
