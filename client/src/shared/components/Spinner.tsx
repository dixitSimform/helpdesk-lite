import styles from './Spinner.module.css'

interface SpinnerProps {
  label?: string
}

export function Spinner({ label = 'Loading…' }: SpinnerProps) {
  // Day 9 – accessibility: role="status" makes screen readers announce the label; the circle itself is decoration
  return (
    <div className={styles.wrapper} role="status">
      <span className={styles.circle} aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
