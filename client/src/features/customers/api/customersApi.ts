import { request } from '../../../api/client'
import type { Customer, CreateCustomerRequest, EmailAvailability } from '../types'

export const customersApi = {
  list(signal?: AbortSignal): Promise<Customer[]> {
    return request<Customer[]>('/customers', { signal })
  },

  get(id: number, signal?: AbortSignal): Promise<Customer> {
    return request<Customer>(`/customers/${id}`, { signal })
  },

  // Day 22 – query string: the email goes in `params`, so URLSearchParams encodes the "@" and "+" for us
  checkEmail(email: string, signal?: AbortSignal): Promise<EmailAvailability> {
    return request<EmailAvailability>('/customers/email-availability', { params: { email }, signal })
  },

  create(values: CreateCustomerRequest): Promise<Customer> {
    return request<Customer>('/customers', { method: 'POST', body: values })
  },
}
