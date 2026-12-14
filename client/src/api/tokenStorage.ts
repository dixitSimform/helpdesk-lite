const TOKEN_KEY = 'helpdesk.token'

// Day 3 – try/catch: localStorage can throw, and "no stored token" is a safe answer to fall back to
export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Ignore: the user will have to sign in again after a reload
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore: nothing else to do
  }
}
