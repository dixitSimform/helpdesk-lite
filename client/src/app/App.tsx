import { AppProviders } from './providers'
import { AppRoutes } from './routes'

// Day 21 – organization: App only wires things together; the providers live in providers.tsx, the route table in routes.tsx
function App() {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  )
}

export default App
