import type { ChangeEvent } from 'react'
import { selectSkipClientValidation, useUiStore } from '../stores/uiStore'
import styles from './DevPanel.module.css'

// Dev-only tool (AppLayout renders it only in development). The flags live in the Zustand store, which saves them to localStorage:
// request() reads "simulate errors" with getState() on every call, and the forms select "skip client validation"
export function DevPanel() {
  // Day 31 – selectors: each line subscribes to ONE value, so this panel re-renders only when a flag changes, never when
  // the ticket list or compactView changes
  const simulate = useUiStore((state) => state.simulateErrors)
  const setSimulate = useUiStore((state) => state.setSimulateErrors)
  const skipValidation = useUiStore(selectSkipClientValidation)
  const setSkipValidation = useUiStore((state) => state.setSkipClientValidation)

  // Day 13 – controlled checkbox: the store drives `checked`. No useState and no copy in localStorage to keep in sync
  function handleSimulateChange(event: ChangeEvent<HTMLInputElement>) {
    setSimulate(event.target.checked)
  }

  function handleSkipValidationChange(event: ChangeEvent<HTMLInputElement>) {
    setSkipValidation(event.target.checked)
  }

  return (
    <aside className={styles.panel} aria-label="Developer tools">
      <span className={styles.title}>Dev</span>
      {/* Day 9 – accessibility: wrapping the input in its <label> connects them */}
      <label className={styles.option}>
        <input type="checkbox" checked={simulate} onChange={handleSimulateChange} />
        Simulate API errors
      </label>
      <label className={styles.option}>
        <input type="checkbox" checked={skipValidation} onChange={handleSkipValidationChange} />
        Skip client validation
      </label>
    </aside>
  )
}
