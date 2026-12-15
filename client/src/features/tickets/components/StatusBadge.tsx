import { STATUS_LABELS } from '../../../config/constants'
import { Badge } from '../../../shared/components'
import type { BadgeTone } from '../../../shared/components'
import type { TicketStatus } from '../types'

// Day 8 – Record<Union, …>: TypeScript errors if a status has no tone
const STATUS_TONES: Record<TicketStatus, BadgeTone> = {
  open: 'info',
  in_progress: 'warning',
  resolved: 'success',
  closed: 'neutral',
}

interface StatusBadgeProps {
  status: TicketStatus
}

// Day 10 – composition: a ticket-specific component built from the generic Badge
export function StatusBadge({ status }: StatusBadgeProps) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>
}
