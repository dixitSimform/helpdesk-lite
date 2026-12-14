// Day 5 – interface: the short form the API nests inside a ticket
export interface CustomerSummary {
  id: number
  name: string
}

// Day 5 – optional/nullable: `company` is always present in the JSON, but its value can be null
export interface Customer extends CustomerSummary {
  email: string
  company: string | null
  createdAt: string
  ticketCount: number
}

// What the "add customer" form sends. Day 5 – optional property: company may be left out
export interface CreateCustomerRequest {
  name: string
  email: string
  company?: string
}

// GET /customers/email-availability?email=…
export interface EmailAvailability {
  available: boolean
}
