import { Button } from './Button'
import styles from './Pagination.module.css'

interface PaginationProps {
  page: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, total, pageSize, onPageChange }: PaginationProps) {
  // Day 12 – derived values: worked out from the props on every render, never stored in state
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  // A URL like ?page=99 can be past the end; clamp so "Previous" steps back to a real page
  const current = Math.min(page, totalPages)

  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <Button variant="secondary" size="sm" disabled={current <= 1} onClick={() => onPageChange(current - 1)}>
        Previous
      </Button>
      <span aria-live="polite">
        Page {current} of {totalPages}
      </span>
      <Button variant="secondary" size="sm" disabled={current >= totalPages} onClick={() => onPageChange(current + 1)}>
        Next
      </Button>
    </nav>
  )
}
