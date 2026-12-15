import type { ReactNode } from 'react'
import styles from './Badge.module.css'

// Day 8 – union type: the colour "tones" a badge can have
export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

interface BadgeProps {
  tone?: BadgeTone
  // Day 8 – typing children: ReactNode accepts text, elements, numbers…
  children: ReactNode
}

export function Badge({ tone = 'neutral', children }: BadgeProps) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>
}
