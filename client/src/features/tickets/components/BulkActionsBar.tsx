import { useState } from 'react'
import { STATUS_LABELS, TICKET_STATUSES } from '../../../config/constants'
import { Button, Field, Select } from '../../../shared/components'
import { pluralize } from '../../../shared/utils/format'
import type { TicketStatus } from '../types'
import styles from './BulkActionsBar.module.css'

interface BulkActionsBarProps {
  // Day 28 – lifted state: the bar only RECEIVES the count and reports Apply / Clear. The selection itself lives in the page
  selectedCount: number
  isApplying: boolean
  onApply: (status: TicketStatus) => void
  onClear: () => void
}

// Day 28 – a sibling of the ticket list: it never sees a card, it just reads the number the page hands it
export function BulkActionsBar({ selectedCount, isApplying, onApply, onClear }: BulkActionsBarProps) {
  // Day 28 – local state: the status picked in the select is read only by this bar, so it stays here (lifting it would
  // make the page re-render for every choice that nobody else cares about)
  const [status, setStatus] = useState<TicketStatus | undefined>(undefined)

  return (
    // Day 25 – disabled actions: a disabled <fieldset> locks every control inside while the requests run
    <fieldset className={styles.bar} disabled={isApplying}>
      <legend className={styles.legend}>Bulk actions</legend>
      {/* Day 12 – role="status": a screen reader announces the count politely when it changes */}
      <p role="status" className={styles.count}>
        {selectedCount} selected
      </p>
      <Field label="Set status to" htmlFor="bulk-status">
        <Select
          id="bulk-status"
          value={status}
          options={TICKET_STATUSES}
          labels={STATUS_LABELS}
          emptyLabel="Choose a status…"
          onChange={setStatus}
        />
      </Field>
      <div className={styles.buttons}>
        {/* Apply needs a chosen status, so it stays disabled until there is one */}
        <Button disabled={status === undefined} onClick={() => status && onApply(status)}>
          {isApplying ? 'Applying…' : `Apply to ${pluralize(selectedCount, 'ticket')}`}
        </Button>
        <Button variant="ghost" onClick={onClear}>
          Clear selection
        </Button>
      </div>
    </fieldset>
  )
}
