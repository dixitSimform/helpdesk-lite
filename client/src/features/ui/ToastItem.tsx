import { useEffect } from 'react'
import styles from './Toasts.module.css'

export type ToastTone = 'success' | 'error' | 'info'

// How long a toast stays on screen before it removes itself
const TOAST_DURATION_MS = 4000

interface ToastItemProps {
  id: number
  message: string
  tone: ToastTone
  onDismiss: (id: number) => void
}

export function ToastItem({ id, message, tone, onDismiss }: ToastItemProps) {
  // Day 17 – effect + cleanup: each toast owns its timer. If it is dismissed by hand first, the cleanup cancels the timer
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [id, onDismiss])

  return (
    <div className={`${styles.toast} ${styles[tone]}`}>
      <span>{message}</span>
      {/* Day 9 – accessibility: a real <button> with a text label for screen readers */}
      <button type="button" className={styles.close} onClick={() => onDismiss(id)} aria-label="Dismiss notification">
        ×
      </button>
    </div>
  )
}
