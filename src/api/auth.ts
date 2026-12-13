import { request } from './http'
import type { Person } from './types'

export const register = (name: string, email: string, password: string) =>
  request<Person>('/api/auth/accounts', { method: 'POST', body: { name, email, password } })

export const login = (email: string, password: string) =>
  request<Person>('/api/auth/sessions', { method: 'POST', body: { email, password } })

export const logout = () => request<void>('/api/auth/sessions/current', { method: 'DELETE' })

export const getMe = () => request<Person>('/api/persons/me')
