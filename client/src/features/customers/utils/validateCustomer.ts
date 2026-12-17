import type { FieldErrors } from '../../../shared/utils/validation'

// What the "add customer" form holds. All three are plain strings because that is what inputs give us
export interface CustomerFormValues {
  name: string
  email: string
  company: string
}

// A simple "something@something.tld" check; the server's IsEmail is stricter and has the final say
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email)
}

// Day 7 – a Validator<CustomerFormValues>, mirroring CreateCustomerDto on the server (Step 6)
export function validateCustomer(values: CustomerFormValues): FieldErrors<CustomerFormValues> {
  const errors: FieldErrors<CustomerFormValues> = {}

  const name = values.name.trim()
  if (name.length === 0) errors.name = 'Name is required'
  else if (name.length < 2 || name.length > 80) errors.name = 'Name must be 2 to 80 characters'

  const email = values.email.trim()
  if (email.length === 0) errors.email = 'Email is required'
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address'

  // Company is optional: an empty box is fine, only a too-long value is an error
  if (values.company.trim().length > 120) errors.company = 'Company must be at most 120 characters'

  return errors
}
