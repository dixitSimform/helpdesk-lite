import type { ReactNode } from 'react'
import { AuthProvider } from '../features/auth'
import { ThemeProvider, ToastProvider } from '../features/ui'

// Day 29 – Context: all app-wide providers in one place. A provider can only be read by components BELOW it, and it can
// itself use only the providers ABOVE it, so the order is a dependency order:
//   Theme  – needs nothing; outermost so everything (even the toasts) is drawn in the chosen theme
//   Toast  – needs nothing, but sits above Auth so auth code can show a toast (e.g. "session expired") later
//   Auth   – may use toasts; wraps the pages, which all use useAuth()
// The router lives inside AppRoutes, below all of these, so every page can use all three
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
