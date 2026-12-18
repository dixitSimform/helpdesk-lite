// Day 25 – async states: ONE union instead of separate isLoading / error / data flags, so impossible mixes
// (loading AND error, data AND error…) cannot exist. `status` tells TypeScript which other field is available
export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T }

// Day 6 – discriminated union: the life of ONE form submission. Success is not a state: it is announced by a toast (Day 29),
// and the form goes straight back to `idle`. `status` is the tag, so only the `error` member
// has a `message`, and TypeScript refuses to read it anywhere else. (AsyncState above is about loading data;
// this one is about sending it.)
export type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }
