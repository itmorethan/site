import { request } from '@/shared/api/http'
import type { Page, Person, Role, SortDirection } from '@/shared/api/types'

export interface PersonFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  search?: string
  role?: Role | ''
  companyId?: string
  teamId?: string
}

export interface PersonCreatePayload {
  name: string
  email: string
  role: Role
  companyId: string | null
  teamId: string | null
}

export interface PersonUpdatePayload {
  role: Role
  companyId: string | null
  teamId: string | null
}

const base = (personId: string) => `/api/persons/${encodeURIComponent(personId)}`

export const getPersons = (filter?: PersonFilter, signal?: AbortSignal) =>
  request<Page<Person>>('/api/persons', { query: { ...filter }, signal })

export const getPerson = (personId: string, signal?: AbortSignal) => request<Person>(base(personId), { signal })

export const createPerson = (body: PersonCreatePayload) => request<Person>('/api/persons', { method: 'POST', body })

export const updatePerson = (personId: string, body: PersonUpdatePayload) =>
  request<Person>(base(personId), { method: 'PUT', body })

export const deletePerson = (personId: string) => request<void>(base(personId), { method: 'DELETE' })

export const dismissPerson = (personId: string) => request<void>(`${base(personId)}/dismiss`, { method: 'POST' })
