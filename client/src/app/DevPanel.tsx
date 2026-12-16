import { useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  getSimulateErrors,
  getSkipClientValidation,
  setSimulateErrors,
  setSkipClientValidation,
} from '../config/devFlags'
import styles from './DevPanel.module.css'

// Dev-only tool (AppLayout renders it only in development). Each flag lives in localStorage and is read when it is needed:
// request() reads "simulate errors" on every call, and the forms read "skip client validation" on every render and submit
export function DevPanel() {
  // Day 15 – lazy initial state: read localStorage once, on the first render, not on every render
  const [simulate, setSimulate] = useState(getSimulateErrors)
  const [skipValidation, setSkipValidation] = useState(getSkipClientValidation)

  // Day 13 – controlled checkbox: React state drives `checked`; each handler updates state and storage together
  function handleSimulateChange(event: ChangeEvent<HTMLInputElement>) {
    setSimulate(event.target.checked)
    setSimulateErrors(event.target.checked)
  }

  function handleSkipValidationChange(event: ChangeEvent<HTMLInputElement>) {
    setSkipValidation(event.target.checked)
    setSkipClientValidation(event.target.checked)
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
