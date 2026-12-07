import { env } from './config/env'

function App() {
  return (
    <main>
      <h1>HelpDesk Lite</h1>
      {/* Day 24 – environment configuration: the API URL comes from client/.env */}
      <p>API URL: {env.apiUrl}</p>
    </main>
  )
}

export default App
