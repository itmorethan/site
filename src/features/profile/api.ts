import { request } from '@/shared/api/http'
import type { Person } from '@/shared/api/types'

export interface ProfilePayload {
  name: string
  email: string
  githubUsername: string | null
}

export interface PasswordChangePayload {
  currentPassword: string
  newPassword: string
}

export const getProfile = (signal?: AbortSignal) => request<Person>('/api/persons/me', { signal })

export const updateProfile = (body: ProfilePayload) => request<Person>('/api/persons/me', { method: 'PUT', body })

export const changePassword = (body: PasswordChangePayload) =>
  request<void>('/api/persons/me/password', { method: 'PUT', body })

export const deleteAccount = () => request<void>('/api/persons/me', { method: 'DELETE' })
