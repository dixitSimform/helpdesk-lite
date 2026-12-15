// Day 25 – async states: ONE union instead of separate isLoading / error / data flags, so impossible mixes
// (loading AND error, data AND error…) cannot exist. `status` tells TypeScript which other field is available
export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T }
