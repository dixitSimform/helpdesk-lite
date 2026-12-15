// Day 8 – a typed helper: Field and the form control must agree on these ids so aria-describedby points at the right text
export function getFieldIds(controlId: string): { hintId: string; errorId: string } {
  return { hintId: `${controlId}-hint`, errorId: `${controlId}-error` }
}
