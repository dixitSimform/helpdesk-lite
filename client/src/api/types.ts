// Day 7 – generics: one list shape for every endpoint that pages, with the item type filled in by the caller
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

// Day 5 – optional property: `fieldErrors` only exists on validation errors (400) and the duplicate-email 409
// This is the error shape every endpoint returns (see docs/API-NOTES.md)
export interface ApiErrorBody {
  statusCode: number
  message: string
  fieldErrors?: Record<string, string>
}
