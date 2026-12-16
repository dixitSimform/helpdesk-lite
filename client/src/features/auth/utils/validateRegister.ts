import type { FieldErrors } from '../../../shared/utils/validation'

// What the register form holds. Same fields as RegisterRequest, but it's the form's own type: the form state is not the request
export interface RegisterValues {
  name: string
  email: string
  password: string
}

// A simple "something@something.tld" check; the server's IsEmail is stricter and has the final say
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Day 7 – a Validator<RegisterValues> (values in, FieldErrors out), mirroring RegisterDto on the server (Step 4)
export function validateRegister(values: RegisterValues): FieldErrors<RegisterValues> {
  const errors: FieldErrors<RegisterValues> = {}

  const name = values.name.trim()
  if (name.length === 0) errors.name = 'Name is required'
  else if (name.length < 2 || name.length > 60) errors.name = 'Name must be 2 to 60 characters'

  const email = values.email.trim()
  if (email.length === 0) errors.email = 'Email is required'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address'

  if (values.password.length === 0) errors.password = 'Password is required'
  else if (values.password.length < 8) errors.password = 'Password must be at least 8 characters'
  else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = 'Password must contain at least one letter and one number'
  }

  return errors
}
