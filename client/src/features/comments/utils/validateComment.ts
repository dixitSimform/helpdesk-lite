import type { FieldErrors } from '../../../shared/utils/validation'

export const COMMENT_MAX_LENGTH = 1000

// What the form keeps in state (the request has the same two fields, see CreateCommentRequest)
export interface CommentFormValues {
  body: string
  internal: boolean
}

// Day 7 – a Validator<CommentFormValues>. The rules mirror CreateCommentDto on the server (1 to 1000 characters),
// which checks again anyway: the client only saves a round trip
export function validateComment(values: CommentFormValues): FieldErrors<CommentFormValues> {
  const errors: FieldErrors<CommentFormValues> = {}

  // The request sends the trimmed text, so the rules count the trimmed text too
  const length = values.body.trim().length
  if (length === 0) errors.body = 'Comment is required'
  else if (length > COMMENT_MAX_LENGTH) errors.body = `Comment must be at most ${COMMENT_MAX_LENGTH} characters`

  return errors
}
