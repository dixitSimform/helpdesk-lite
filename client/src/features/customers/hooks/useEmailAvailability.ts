import { useEffect, useState } from 'react'
import { isAbortError } from '../../../api/errors'
import { customersApi } from '../api/customersApi'
import { isValidEmail } from '../utils/validateCustomer'

// Day 6 – union of string literals: the five things the check can be doing
export type EmailCheckStatus = 'idle' | 'checking' | 'available' | 'taken' | 'error'

// How long the user must stop typing before we ask the server
const DEBOUNCE_MS = 400

// A finished check, tagged with the email it answered
interface Settled {
  email: string
  result: 'available' | 'taken' | 'error'
}

// Day 16 – custom hook: all the async-validation logic lives here, so the form only reads a status
// Day 27 – async validation: ask the server whether the email is free, without hammering it on every keystroke
export function useEmailAvailability(rawEmail: string): EmailCheckStatus {
  const [settled, setSettled] = useState<Settled | undefined>(undefined)

  // The server stores emails trimmed and lower-cased, so we ask about that form.
  // An empty or invalid email is not worth a request: `undefined` means "nothing to check"
  const trimmed = rawEmail.trim().toLowerCase()
  const email = isValidEmail(trimmed) ? trimmed : undefined

  // Day 17 – dependency array: `email` is a string, compared by value, so the effect re-runs exactly when the text changes.
  // If it were left out, the effect would keep checking the FIRST email that was ever typed (a stale closure)
  useEffect(() => {
    if (email === undefined) return

    // Day 17 – cleanup: ONE function undoes both things this run started. Typing again (or leaving the page)
    // cancels the timer if it hasn't fired (debounce) and aborts the request if it has (abort)
    const controller = new AbortController()
    const timer = setTimeout(() => {
      customersApi
        .checkEmail(email, controller.signal)
        .then(({ available }) => setSettled({ email, result: available ? 'available' : 'taken' }))
        .catch((err: unknown) => {
          // Day 17 – an aborted check is not an error, the user simply typed something else
          if (isAbortError(err)) return
          setSettled({ email, result: 'error' })
        })
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [email])

  // Day 18 – common mistake: no setState('checking') inside the effect. The status is derived instead:
  // if the stored answer is about another email, the answer for THIS email is still on its way
  if (email === undefined) return 'idle'
  if (settled?.email === email) return settled.result
  return 'checking'
}
