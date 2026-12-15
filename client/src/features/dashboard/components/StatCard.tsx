import styles from './StatCard.module.css'

interface StatCardProps {
  label: string
  value: number
}

// Day 10 – composition: a tiny presentational component; the page decides which numbers to show
export function StatCard({ label, value }: StatCardProps) {
  return (
    // A description list pairs each number with its label for screen readers (<dt> = term, <dd> = value)
    <dl className={styles.stat}>
      <dd className={styles.value}>{value}</dd>
      <dt className={styles.label}>{label}</dt>
    </dl>
  )
}
