import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import type { ReactNode } from 'react'
import { AuthProvider } from '../features/auth'
import { ThemeProvider, ToastProvider } from '../features/ui'
import { queryClient } from './queryClient'

// Day 29 – Context: all app-wide providers in one place. A provider can only be read by components BELOW it, and it can
// itself use only the providers ABOVE it, so the order is a dependency order:
//   Query  – needs nothing, and AuthProvider needs it (to clear the cache on logout), so it is outermost
//   Theme  – needs nothing; above everything else so even the toasts are drawn in the chosen theme
//   Toast  – needs nothing, but sits above Auth so auth code can show a toast (e.g. "session expired") later
//   Auth   – may use toasts and the query client; wraps the pages, which all use useAuth()
// The router lives inside AppRoutes, below all of these, so every page can use all four
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    // Day 31 – QueryClientProvider: puts the client in Context, so useQuery / useMutation / useQueryClient find it
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </ThemeProvider>
      {/* Day 31 – Devtools: a panel that lists every key and whether it is fresh or stale. Dev only: Vite removes the branch
          from a production build, because import.meta.env.DEV is replaced by `false` */}
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  )
}
