import type { FieldErrors } from '../../../shared/utils/validation'
import type { TicketFormValues } from '../types'

// Day 7 – a Validator<TicketFormValues>: values in, FieldErrors out. The rules mirror CreateTicketDto on the server (Step 5),
// which still checks everything again: the client's checks are only there to save a round trip
// `now` is a parameter (not read inside) so the due-date rule is predictable, like toTicketView in Step 10
export function validateTicket(values: TicketFormValues, now: Date = new Date()): FieldErrors<TicketFormValues> {
  const errors: FieldErrors<TicketFormValues> = {}

  // The request sends trimmed text (see toCreateRequest), so the length rules count the trimmed text too
  const subject = values.subject.trim()
  if (subject.length === 0) errors.subject = 'Subject is required'
  else if (subject.length < 5) errors.subject = 'Subject must be at least 5 characters'
  else if (subject.length > 120) errors.subject = 'Subject must be at most 120 characters'

  const description = values.description.trim()
  if (description.length === 0) errors.description = 'Description is required'
  else if (description.length < 20) errors.description = 'Description must be at least 20 characters'

  if (values.customerId === '') errors.customerId = 'Customer is required'

  // Cross-field rule: it depends on priority, but the message belongs next to the Agent field
  if (values.priority === 'urgent' && values.agentId === '') {
    errors.agentId = 'Urgent tickets must be assigned to an agent'
  }

  // Day 6 – "YYYY-MM-DD" strings sort the same as the dates they stand for, so a plain string comparison works.
  // The server compares against the start of today in UTC, so the client uses the UTC date as well
  const today = now.toISOString().slice(0, 10)
  if (values.dueDate !== '' && values.dueDate < today) errors.dueDate = 'Due date cannot be in the past'

  return errors
}
