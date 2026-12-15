import { AuthProvider } from '../features/auth'
import { AppRoutes } from './routes'

// Day 21 – organization: App only wires things together; the route table lives in routes.tsx
function App() {
  return (
    // Day 29 – Context: everything below can call useAuth(); the provider sits above the router's pages
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}

export default App
