import { useEffect, useState } from 'react'

// Day 16 – custom hook: a function that starts with `use` and calls other hooks, so any component can reuse this logic
// Day 7 – generic: works for any value type; the hook returns the same type it was given
export function useDebounce<T>(value: T, delayMs = 400): T {
  const [debounced, setDebounced] = useState(value)

  // Day 17 – dependency array: a new timer starts whenever the value (or the delay) changes
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)

    // Day 17 – cleanup: typing again before the delay ends cancels the old timer, so only the last value gets through
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
