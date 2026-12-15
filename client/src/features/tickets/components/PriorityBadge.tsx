import { PRIORITY_LABELS } from '../../../config/constants'
import { Badge } from '../../../shared/components'
import type { BadgeTone } from '../../../shared/components'
import type { TicketPriority } from '../types'

// Day 8 – Record<Union, …>: TypeScript errors if a priority has no tone
const PRIORITY_TONES: Record<TicketPriority, BadgeTone> = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  urgent: 'danger',
}

interface PriorityBadgeProps {
  priority: TicketPriority
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return <Badge tone={PRIORITY_TONES[priority]}>{PRIORITY_LABELS[priority]}</Badge>
}
