import { useId } from 'react'
import type { ReactNode } from 'react'
import styles from './Card.module.css'

interface CardProps {
  title?: string
  // Day 10 – composition: the caller decides what goes in the actions slot (a Button, a Link, a group of both…)
  actions?: ReactNode
  children: ReactNode
}

export function Card({ title, actions, children }: CardProps) {
  // Day 9 – accessibility: ties the section to its heading so screen readers announce it as a named region
  const titleId = useId()

  return (
    <section className={styles.card} aria-labelledby={title ? titleId : undefined}>
      {(title || actions) && (
        <header className={styles.header}>
          {title && (
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
          )}
          {actions && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}
