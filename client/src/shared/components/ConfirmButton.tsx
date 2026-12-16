import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'

// After this long without a second click, the button goes back to its first state
const CONFIRM_TIMEOUT_MS = 3000

interface ConfirmButtonProps {
  // What the button says at rest (children) and after the first click
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
}

// Day 11 – state: `isArmed` is false until the first click, true until the second click or the timeout
export function ConfirmButton({ children, confirmLabel, onConfirm, disabled = false }: ConfirmButtonProps) {
  const [isArmed, setIsArmed] = useState(false)

  // Day 17 – effect with cleanup: the timer starts when the button is armed. If the user clicks again, or leaves the page,
  // the cleanup clears it, so it can never fire later and update a component that is gone
  useEffect(() => {
    if (!isArmed) return
    const timer = setTimeout(() => setIsArmed(false), CONFIRM_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [isArmed])

  function handleClick() {
    if (!isArmed) {
      setIsArmed(true)
      return
    }
    setIsArmed(false)
    onConfirm()
  }

  return (
    <Button variant="danger" disabled={disabled} onClick={handleClick}>
      {isArmed ? confirmLabel : children}
    </Button>
  )
}
