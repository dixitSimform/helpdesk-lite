import { useEffect, useState } from 'react'
import { getErrorMessage, isAbortError, isApiError } from '../../../api/errors'
import { STATUS_LABELS, TICKET_STATUSES } from '../../../config/constants'
import { Field, Select } from '../../../shared/components'
import { agentsApi } from '../../agents/api/agentsApi'
import type { Agent } from '../../agents/types'
import { ticketsApi } from '../api/ticketsApi'
import type { TicketChanges, TicketStatus, TicketView } from '../types'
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
  const [selection, setSelection] = useState<Selection>(() => toSelection(ticket))
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const [agents, setAgents] = useState<Agent[] | undefined>(undefined)

  // Day 18 – adjusting state while rendering: when the ticket changes from outside (saved on the Edit tab), the selects
  // follow it. React re-renders at once with the new state, so there is no render with stale values
  const [syncedUpdatedAt, setSyncedUpdatedAt] = useState(ticket.updatedAt)
  if (syncedUpdatedAt !== ticket.updatedAt) {
    setSyncedUpdatedAt(ticket.updatedAt)
    setSelection(toSelection(ticket))
  }

  useEffect(() => {
    // Day 17 – cleanup: abort the request if the header goes away first
    const controller = new AbortController()
    agentsApi
      .list(controller.signal)
      .then(setAgents)
      .catch((err: unknown) => {
        if (!isAbortError(err)) setError(`Could not load agents: ${getErrorMessage(err)}`)
      })
    return () => controller.abort()
  }, [])

  // Day 24 – CRUD "update" with PATCH: `changes` holds only the field that changed
  async function save(next: Selection, changes: TicketChanges) {
    // Day 1 – primitive vs reference: `previous` is the object that `selection` pointed at. State is never mutated
    // (setSelection gets a NEW object), so this copy still holds the old values if the request fails
    const previous = selection
    setSelection(next)
    setError(undefined)
    setIsSaving(true)
    try {
      onTicketChange(await ticketsApi.patch(ticket.id, changes))
    } catch (err) {
      // Put the old value back, so the select tells the truth about what the server has
      setSelection(previous)
      setError(describeError(err))
    } finally {
      // Day 25 – disabled actions: both selects are locked while a request is running
      setIsSaving(false)
    }
  }

  function handleStatusChange(status: TicketStatus | undefined) {
    if (status === undefined || status === selection.status) return
    void save({ ...selection, status }, { status })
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
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
