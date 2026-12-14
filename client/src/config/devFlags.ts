const SIMULATE_ERRORS_KEY = 'helpdesk.simulateErrors'

// Day 3 – try/catch: localStorage can throw (private mode, storage disabled), and a dev flag must never crash the app
export function getSimulateErrors(): boolean {
  try {
    return localStorage.getItem(SIMULATE_ERRORS_KEY) === 'true'
  } catch {
    return false
  }
}

export function setSimulateErrors(value: boolean): void {
  try {
    localStorage.setItem(SIMULATE_ERRORS_KEY, String(value))
  } catch {
    // Ignore: the flag simply stays off
  }
}
