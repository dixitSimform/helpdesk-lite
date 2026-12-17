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
  // Day 28 – avoiding duplicated state: the ticket prop already holds the saved status and agent, so they are NOT copied
  // into state. `pending` holds only what the user just picked and the server hasn't confirmed yet (undefined = nothing)
  const [pending, setPending] = useState<Selection | undefined>(undefined)
  const [error, setError] = useState<string | undefined>(undefined)
  const [agents, setAgents] = useState<Agent[] | undefined>(undefined)

  // Day 28 – derived state: the selects show the pending pick while saving, otherwise the ticket itself. When the ticket
  // changes from outside (saved on the Edit tab) the selects follow with no syncing code, and a failed save needs no "undo"
  const selection = pending ?? toSelection(ticket)
  const isSaving = pending !== undefined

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
    // Show the new value at once; it stays only until the request ends
    setPending(next)
    setError(undefined)
    try {
      onTicketChange(await ticketsApi.patch(ticket.id, changes))
    } catch (err) {
      setError(describeError(err))
    } finally {
      // Day 25 – disabled actions: `isSaving` is true while `pending` is set, so both selects stay locked until here.
      // Clearing it shows the ticket again: the new one after a success, the unchanged one after a failure
      setPending(undefined)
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
