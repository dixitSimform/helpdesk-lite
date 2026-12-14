const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

// "1 ticket", "3 tickets". Pass the plural when adding "s" is wrong ("1 category", "2 categories")
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

// "14 Dec 2026". The API sends ISO strings, so convert to a Date only at the moment of display
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// "3 days ago" or "in 2 hours". `now` is a parameter so the result is predictable (and testable)
export function formatRelative(iso: string, now: Date = new Date()): string {
  const diffMs = now.getTime() - new Date(iso).getTime()
  const distanceMs = Math.abs(diffMs)

  if (distanceMs < MINUTE_MS) return 'just now'

  // Day 1 – conditionals: pick the largest unit that fits
  const [amount, unit] =
    distanceMs >= DAY_MS
      ? [Math.round(distanceMs / DAY_MS), 'day']
      : distanceMs >= HOUR_MS
        ? [Math.round(distanceMs / HOUR_MS), 'hour']
        : [Math.round(distanceMs / MINUTE_MS), 'minute']

  const text = pluralize(amount, unit)
  return diffMs >= 0 ? `${text} ago` : `in ${text}`
}
