import { Button } from './Button'
import styles from './ErrorState.module.css'

interface ErrorStateProps {
  message: string
  // Day 8 – typing a callback prop: optional, takes nothing, returns nothing. The Retry button only shows when it's given
  onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    // Day 9 – accessibility: role="alert" makes screen readers announce the error as soon as it appears
    <div className={styles.wrapper} role="alert">
      <p className={styles.message}>{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
