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

const SKIP_CLIENT_VALIDATION_KEY = 'helpdesk.skipClientValidation'

// Lets the forms skip its own checks, so a bad body reaches the server and its 400 messages can be seen (Step 17).
// `import.meta.env.DEV` is false in a production build, so a leftover value in localStorage can never switch validation off there
export function getSkipClientValidation(): boolean {
  if (!import.meta.env.DEV) return false
  try {
    return localStorage.getItem(SKIP_CLIENT_VALIDATION_KEY) === 'true'
  } catch {
    return false
  }
}

export function setSkipClientValidation(value: boolean): void {
  try {
    localStorage.setItem(SKIP_CLIENT_VALIDATION_KEY, String(value))
  } catch {
    // Ignore: the flag simply stays off
  }
}
