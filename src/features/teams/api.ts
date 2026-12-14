import { request } from '@/shared/api/http'
import type { Team } from '@/features/teams/types'
import type { Page, Person, Role, SortDirection } from '@/shared/api/types'

export interface TeamFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  companyId?: string
  name?: string
}

export interface TeamPayload {
  name: string
  teamleadId: string | null
  companyId: string | null
}

const base = (teamId: string) => `/api/teams/${encodeURIComponent(teamId)}`

export const getTeams = (filter?: TeamFilter, signal?: AbortSignal) =>
  request<Page<Team>>('/api/teams', { query: { ...filter }, signal })

export const getTeam = (teamId: string, signal?: AbortSignal) => request<Team>(base(teamId), { signal })

export const createTeam = (body: TeamPayload) => request<Team>('/api/teams', { method: 'POST', body })

export const updateTeam = (teamId: string, body: TeamPayload) => request<Team>(base(teamId), { method: 'PUT', body })

export const deleteTeam = (teamId: string) => request<void>(base(teamId), { method: 'DELETE' })

export const getTeamMembers = (teamId: string, role?: Role | '', signal?: AbortSignal) =>
  request<Person[]>(`${base(teamId)}/members`, { query: { role: role || undefined }, signal })

export const addTeamMember = (teamId: string, personId: string) =>
  request<Person>(`${base(teamId)}/members/${encodeURIComponent(personId)}`, { method: 'PUT' })

export const removeTeamMember = (teamId: string, personId: string) =>
  request<void>(`${base(teamId)}/members/${encodeURIComponent(personId)}`, { method: 'DELETE' })
