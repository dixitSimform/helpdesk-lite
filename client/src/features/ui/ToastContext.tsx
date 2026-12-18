import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ToastItem } from './ToastItem'
import type { ToastTone } from './ToastItem'
import styles from './Toasts.module.css'

interface Toast {
  id: number
  message: string
  tone: ToastTone
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void
}

// Day 29 – Context: `undefined` is the "no provider above me" value, which useToast() turns into a clear error
const ToastContext = createContext<ToastContextValue | undefined>(undefined)

// Day 29 – why toasts suit Context: any component, on any page, may need to say "saved" or "failed". The message has to outlive
// the page that asked for it (a toast shown just before a redirect), so its state cannot live in that page
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  // Day 15 – useRef: a counter for unique ids. Changing it must not re-render, so it is not state
  const nextId = useRef(1)

  // Day 16 – useCallback + Day 11 – updater function: both functions use only setToasts and the ref, so they never change.
  // That keeps `value` stable below
  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = nextId.current++
    // Day 1 – immutability: a new array, never push() on the old one
    setToasts((current) => [...current, { id, message, tone }])
  }, [])

  // Day 15 – useMemo: `value` never changes. When a toast appears only ToastProvider re-renders (the toast list), and the
  // components that call useToast() do NOT: React skips `children`, which is the same element as before
  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Day 25 – feedback: the live region exists BEFORE the first toast, otherwise screen readers may not announce it */}
      <div className={styles.region} role="status" aria-live="polite">
        {/* Day 13 – map + key: the id is unique and stable, so each toast keeps its own timer while others come and go */}
        {toasts.map((toast) => (
          <ToastItem key={toast.id} id={toast.id} message={toast.message} tone={toast.tone} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// Day 16 – custom hook: components call useToast() and never see `undefined`
// eslint-disable-next-line react/only-export-components -- the hook and its provider belong together
export function useToast(): ToastContextValue {
  const value = useContext(ToastContext)
  if (!value) {
    throw new Error('useToast must be used inside <ToastProvider>')
  }
  return value
}
