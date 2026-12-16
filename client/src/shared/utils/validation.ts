// Day 7 – mapped type: one optional message per field of T. `keyof T` means a typo in a field name won't compile
export type FieldErrors<T> = Partial<Record<keyof T, string>>

// Day 6 – function type: a validator takes the form's values and returns the errors it found ({} means valid)
export type Validator<T> = (values: T) => FieldErrors<T>

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean)
}

// Day 6 – the first field (in DOM order) that has an error, so the form knows where to move the focus
export function firstInvalidField<K extends string>(errors: Partial<Record<K, string>>, order: readonly K[]): K | undefined {
  return order.find((field) => Boolean(errors[field]))
}

// Day 6 – narrowing: the API sends `fieldErrors` as a plain Record<string, string>. Keys that match a field of this form
// become field errors; the messages of any other key are returned in `unmatched`, so the form can show them in its banner
export function splitServerErrors<K extends string>(
  serverErrors: Record<string, string>,
  fields: readonly K[],
): { fieldErrors: Partial<Record<K, string>>; unmatched: string[] } {
  const fieldErrors: Partial<Record<K, string>> = {}
  const unmatched: string[] = []

  for (const [key, message] of Object.entries(serverErrors)) {
    // `find` hands back the matching K (or undefined), so no `as K` cast is needed
    const field = fields.find((candidate) => candidate === key)
    if (field) fieldErrors[field] = message
    else unmatched.push(message)
  }

  return { fieldErrors, unmatched }
}
