import { useState } from 'react'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { STATUS_LABELS, TICKET_STATUSES } from '../../../config/constants'
import { Field, Select } from '../../../shared/components'
import { useAgents } from '../../agents/hooks/useAgents'
import { useToast } from '../../ui'
import { ticketsApi } from '../api/ticketsApi'
import type { TicketChanges, TicketStatus, TicketView } from '../types'
import { withStatus } from '../utils/ticketUtils'
import styles from './TicketControls.module.css'

interface TicketQuickChangeProps {
  ticket: TicketView
  onTicketChange: (ticket: TicketView) => void
}

// What the two selects show. `agentId` is a string because an <option> value is always a string ('' = Unassigned)
interface Selection {
  status: TicketStatus
  agentId: string
}

function toSelection(ticket: TicketView): Selection {
  return { status: ticket.status, agentId: ticket.agentId === null ? '' : String(ticket.agentId) }
}

// A 400 carries one message per field ("Urgent tickets must be assigned to an agent"): show those instead of "Validation failed"
function describeError(err: unknown): string {
  if (isApiError(err) && err.fieldErrors) return Object.values(err.fieldErrors).join(' ')
  return getErrorMessage(err)
}

export function TicketQuickChange({ ticket, onTicketChange }: TicketQuickChangeProps) {
  // Day 28 – avoiding duplicated state: the ticket prop already holds the saved status and agent, so they are NOT copied
  // into state. `pending` holds only what the user just picked and the server hasn't confirmed yet (undefined = nothing)
  const [pending, setPending] = useState<Selection | undefined>(undefined)
  const [error, setError] = useState<string | undefined>(undefined)
  // Day 30 – the agent list is cached server state: shared with the other screens and shown at once when already loaded
  const { data: agents, error: agentsError } = useAgents()
  // Day 29 – Context consumer: a failed status change is reported with a toast
  const { showToast } = useToast()

  // Day 28 – derived state: the selects show the pending pick while saving, otherwise the ticket itself. When the ticket
  // changes from outside (saved on the Edit tab) the selects follow with no syncing code, and a failed agent save needs no "undo"
  const selection = pending ?? toSelection(ticket)
  const isSaving = pending !== undefined
  // Day 18 – derived: a failed agent list only matters while there is no copy to show
  const shownError = error ?? (agents === undefined && agentsError ? `Could not load agents: ${agentsError}` : undefined)

  // Day 30 – OPTIMISTIC UPDATE: when `optimisticTicket` is given, the page shows it immediately and the PATCH runs behind it.
  // If the server refuses, the ticket as it was before (`before`) is put back and a toast says why.
  //
  // When an optimistic update is appropriate:
  //   • the action almost always succeeds (a status change by someone allowed to make it),
  //   • the result is easy to predict on the client (only `status` changes),
  //   • undoing it is cheap and harmless (put the old ticket back).
  // When it is NOT:
  //   • the server decides the outcome (validation, uniqueness: a new customer's email, a created ticket's id),
  //   • the result depends on data the client doesn't have (a new id, a server-set date),
  //   • a wrong guess is costly or hard to undo (a payment, a delete, an email sent).
  // So the agent change and the creates in this app wait for the server.
  //
  // Day 24 – CRUD "update" with PATCH: `changes` holds only the field that changed
  async function save(next: Selection, changes: TicketChanges, optimisticTicket?: TicketView) {
    // The ticket as it is right now: what a rollback restores
    const before = ticket
    // Show the new value at once; `pending` stays only until the request ends
    setPending(next)
    setError(undefined)
    if (optimisticTicket) onTicketChange(optimisticTicket)
    try {
      onTicketChange(await ticketsApi.patch(before.id, changes))
    } catch (err) {
      if (optimisticTicket) {
        // Day 30 – rollback: the guess was wrong, so the page goes back to what the server last confirmed
        onTicketChange(before)
        showToast(`Status not changed: ${describeError(err)}`, 'error')
      } else {
        setError(describeError(err))
      }
    } finally {
      // Day 25 – disabled actions: `isSaving` is true while `pending` is set, so both selects stay locked until here.
      // Clearing it shows the ticket again: the new one after a success, the unchanged one after a failure
      setPending(undefined)
    }
  }

  function handleStatusChange(status: TicketStatus | undefined) {
    if (status === undefined || status === selection.status) return
    // Day 1 – withStatus copies the ticket with the new status, which is what the page shows while the PATCH is on its way
    void save({ ...selection, status }, { status }, withStatus(ticket, status))
  }

  function handleAgentChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const agentId = event.target.value
    if (agentId === selection.agentId) return
    void save({ ...selection, agentId }, { agentId: agentId === '' ? null : Number(agentId) })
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
