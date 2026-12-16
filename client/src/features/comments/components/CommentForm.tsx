import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { Button, Field } from '../../../shared/components'
import type { SubmitState } from '../../../shared/types'
import { getFieldIds } from '../../../shared/utils/fieldIds'
import { hasErrors } from '../../../shared/utils/validation'
import { commentsApi } from '../api/commentsApi'
import type { Comment } from '../types'
import { COMMENT_MAX_LENGTH, validateComment } from '../utils/validateComment'
import type { CommentFormValues } from '../utils/validateComment'
import styles from './CommentForm.module.css'

// How long "Comment added" stays on screen before the form goes back to idle
const SUCCESS_MESSAGE_MS = 2000

const EMPTY_VALUES: CommentFormValues = { body: '', internal: false }
const BODY_ID = 'comment-body'
const COUNTER_ID = 'comment-body-count'

interface CommentFormProps {
  ticketId: number
  // Day 8 – callback prop: the form hands the comment the SERVER sent back to its parent, which adds it to the list
  onCreated: (comment: Comment) => void
}

// Day 27 – submission flow: idle → submitting → success | error, with every state shown to the user
export function CommentForm({ ticketId, onCreated }: CommentFormProps) {
  const [values, setValues] = useState<CommentFormValues>(EMPTY_VALUES)
  const [touched, setTouched] = useState(false)
  // Day 27 – ONE state value says where the submission is. No separate isSaving / error / saved flags that could disagree
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' })
  // Day 15 – useRef: a handle on the textarea so an invalid submit can move the cursor there
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  // Day 7 – derived state: the errors and the counter are worked out from `values` on every render, never stored
  const errors = validateComment(values)
  const length = values.body.trim().length
  const isOverLimit = length > COMMENT_MAX_LENGTH
  const bodyError = touched ? errors.body : undefined
  const isSubmitting = submitState.status === 'submitting'

  // Day 17 – cleanup: the "Comment added" message goes away after 2 s. If the user leaves first (or sends another
  // comment, which changes the status), the cleanup cancels the timer, so it never touches a state that is gone
  useEffect(() => {
    if (submitState.status !== 'success') return
    const timer = setTimeout(() => setSubmitState({ status: 'idle' }), SUCCESS_MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [submitState.status])

  function handleBodyChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const { value } = event.target
    setValues((current) => ({ ...current, body: value }))
    // The error message was about the old text, so typing hides it (the Retry button goes with it)
    if (submitState.status === 'error') setSubmitState({ status: 'idle' })
  }

  function handleInternalChange(event: ChangeEvent<HTMLInputElement>) {
    const { checked } = event.target
    setValues((current) => ({ ...current, internal: checked }))
  }

  // Day 27 – the one function behind the button, Ctrl/Cmd+Enter and Retry
  async function submit() {
    // Day 27 – no double submits: a second call while one is running does nothing. (The button is disabled too, but
    // Ctrl+Enter reaches here even from a read-only textarea, so the guard has to be in the function itself)
    if (isSubmitting) return

    // A submit attempt counts as visiting the field, so its error shows. An invalid comment is never sent
    setTouched(true)
    if (hasErrors(errors)) {
      bodyRef.current?.focus()
      return
    }

    setSubmitState({ status: 'submitting' })
    try {
      const comment = await commentsApi.create(ticketId, { body: values.body.trim(), internal: values.internal })
      // Day 27 – success: the server's answer goes to the parent, then the form is cleared
      onCreated(comment)
      setValues(EMPTY_VALUES)
      setTouched(false)
      setSubmitState({ status: 'success' })
    } catch (err) {
      // Day 27 – error: `values` is left alone, so the user keeps their text and can retry
      setSubmitState({ status: 'error', message: describeError(err) })
    }
  }

  // Day 14 – form submission: preventDefault stops the browser's own page-reloading submit
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit()
  }

  // Day 14 – keyboard events: Ctrl+Enter (Cmd+Enter on a Mac) sends the comment from inside the textarea
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      void submit()
    }
  }

  const describedBy = [COUNTER_ID, bodyError ? getFieldIds(BODY_ID).errorId : undefined].filter(Boolean).join(' ')

  return (
    // Day 14 – noValidate: our own checks show the messages, not the browser's pop-ups
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Add a comment">
      <Field label="Add a comment" htmlFor={BODY_ID} error={bodyError}>
        <textarea
          id={BODY_ID}
          name="body"
          ref={bodyRef}
          value={values.body}
          onChange={handleBodyChange}
          onBlur={() => setTouched(true)}
          onKeyDown={handleKeyDown}
          // Day 27 – read-only (not disabled) while sending: the text stays selectable and keeps focus, it just can't change
          readOnly={isSubmitting}
          aria-invalid={Boolean(bodyError)}
          aria-describedby={describedBy}
          className={styles.textarea}
        />
        {/* Day 7 – derived value: the counter is computed from the text, there is no "count" state to keep in sync */}
        <p id={COUNTER_ID} className={isOverLimit ? styles.counterOver : styles.counter}>
          {length} / {COMMENT_MAX_LENGTH}
        </p>
      </Field>

      <label className={styles.checkbox}>
        <input type="checkbox" checked={values.internal} onChange={handleInternalChange} disabled={isSubmitting} />
        Internal note
      </label>

      <div className={styles.actions}>
        {/* Day 25 – disabled action: while the request runs the button can't be clicked again */}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Posting…' : 'Add comment'}
        </Button>
        <span className={styles.hint}>Ctrl+Enter (⌘+Enter) to send</span>
      </div>

      {/* Day 27 – each state gets its own message. `idle` and `submitting` show none: the button already says "Posting…".
          Live regions (role) make a screen reader announce the result without moving the focus */}
      {submitState.status === 'success' && (
        <p role="status" className={styles.success}>
          Comment added
        </p>
      )}
      {submitState.status === 'error' && (
        <div role="alert" className={styles.error}>
          <span>{submitState.message}</span>
          <Button variant="secondary" size="sm" onClick={() => void submit()}>
            Retry
          </Button>
        </div>
      )}
    </form>
  )
}

// A 400 carries the server's own message for the field ("Comment must be 1 to 1000 characters"): show that
// instead of the generic "Validation failed"
function describeError(err: unknown): string {
  if (isApiError(err) && err.fieldErrors) return Object.values(err.fieldErrors).join(' ')
  return getErrorMessage(err)
}
