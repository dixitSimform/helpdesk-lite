// Day 24 – environment configuration: Vite only exposes variables that start with VITE_
const apiUrl = import.meta.env.VITE_API_URL

// Day 24 – fail fast with a clear message instead of sending requests to "undefined/…"
if (!apiUrl) {
  throw new Error('VITE_API_URL is missing. Copy client/.env.example to client/.env.')
}

export const env = {
  apiUrl,
} as const
