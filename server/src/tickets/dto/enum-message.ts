// Builds the error text for an enum field, e.g. "status must be one of: open, in_progress, resolved, closed"
export function oneOf(field: string, allowed: Record<string, string>): { message: string } {
  return { message: `${field} must be one of: ${Object.values(allowed).join(', ')}` };
}
