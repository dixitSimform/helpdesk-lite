import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { getSimulateErrors, setSimulateErrors } from '../config/devFlags'
import styles from './DevPanel.module.css'

// Dev-only tool (AppLayout renders it only in development). The flag lives in localStorage, and request() reads it
// on every call, so the next request (e.g. after a reload or "Try again") sends the X-Simulate-Error header
export function DevPanel() {
  // Day 15 – lazy initial state: read localStorage once, on the first render, not on every render
  const [simulate, setSimulate] = useState(getSimulateErrors)

  // Day 13 – controlled checkbox: React state drives `checked`; the handler updates state and storage together
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setSimulate(event.target.checked)
    setSimulateErrors(event.target.checked)
  }

  return (
    <aside className={styles.panel} aria-label="Developer tools">
      <span className={styles.title}>Dev</span>
      {/* Day 9 – accessibility: wrapping the input in its <label> connects them */}
      <label className={styles.option}>
        <input type="checkbox" checked={simulate} onChange={handleChange} />
        Simulate API errors
      </label>
    </aside>
  )
}
