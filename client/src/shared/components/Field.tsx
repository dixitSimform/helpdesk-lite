import type { ReactNode } from 'react'
import { getFieldIds } from '../utils/fieldIds'
import styles from './Field.module.css'

interface FieldProps {
  label: string
  // The id of the control inside. The <label> points at it, and the hint/error ids are derived from it (see getFieldIds)
  htmlFor: string
  hint?: string
  error?: string
  // Day 10 – composition: the control (input, select, textarea) is passed as children, so Field works with any of them.
  // The control sets aria-invalid={Boolean(error)} and aria-describedby itself
  children: ReactNode
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  const { hintId, errorId } = getFieldIds(htmlFor)

  return (
    <div className={styles.field}>
      {/* Day 9 – accessibility: a real <label htmlFor> so clicking the text focuses the control */}
      <label htmlFor={htmlFor} className={styles.label}>
        {label}
      </label>
      {children}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
