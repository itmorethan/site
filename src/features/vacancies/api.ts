import { request } from '@/shared/api/http'
import type { Contest } from '@/features/contests/types'
import type { LeaderboardEntry, Vacancy, VacancyListItem } from '@/features/vacancies/types'
import type { ApplicationStatus, Page, SortDirection, VacancyStatus } from '@/shared/api/types'

export interface VacancyFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  search?: string
  skillIds?: string[]
  city?: string
  minSalary?: number | null
  experience?: number
  status?: VacancyStatus | ''
  companyId?: string
  teamId?: string
}

export interface VacancyPayload {
  title: string
  summary: string | null
  description: string
  city: string | null
  salaryFrom: number | null
  salaryTo: number | null
  experienceFrom: number | null
  experienceTo: number | null
  skillIds: string[]
}

export interface VacancyStatusResult {
  vacancy: Vacancy
  rejectedApplicationIds: string[]
}

const base = (vacancyId: string) => `/api/vacancies/${encodeURIComponent(vacancyId)}`

export const getVacancies = (filter?: VacancyFilter, signal?: AbortSignal) =>
  request<Page<VacancyListItem>>('/api/vacancies', { query: { ...filter }, signal })

export const getVacancy = (vacancyId: string, signal?: AbortSignal) => request<Vacancy>(base(vacancyId), { signal })

export const createVacancy = (body: VacancyPayload) => request<Vacancy>('/api/vacancies', { method: 'POST', body })

export const updateVacancy = (vacancyId: string, body: VacancyPayload) =>
  request<Vacancy>(base(vacancyId), { method: 'PUT', body })

export const deleteVacancy = (vacancyId: string) => request<void>(base(vacancyId), { method: 'DELETE' })

export const updateVacancyStatus = (vacancyId: string, status: VacancyStatus) =>
  request<VacancyStatusResult>(`${base(vacancyId)}/status`, { method: 'PUT', body: { status } })

export interface LeaderboardFilter {
  page?: number
  size?: number
  motivationWeight?: number
  softSkillsWeight?: number
  petProjectsWeight?: number
  jobExpWeight?: number
  hardSkillsWeight?: number
  workFormatWeight?: number
  contestScoreWeight?: number
  aiScoreWeight?: number
  minScore?: number | null
  status?: ApplicationStatus | ''
  skillIds?: string[]
}

export const getVacancyLeaderboard = (vacancyId: string, filter?: LeaderboardFilter, signal?: AbortSignal) =>
  request<Page<LeaderboardEntry>>(`${base(vacancyId)}/leaderboard`, { query: { ...filter }, signal })

export const getVacancyContests = (vacancyId: string, signal?: AbortSignal) =>
  request<Contest[]>(`${base(vacancyId)}/contests`, { signal })

export const attachContestToVacancy = (vacancyId: string, contestId: string) =>
  request<void>(`${base(vacancyId)}/contests/${encodeURIComponent(contestId)}`, { method: 'PUT' })

export const detachContestFromVacancy = (vacancyId: string, contestId: string) =>
  request<void>(`${base(vacancyId)}/contests/${encodeURIComponent(contestId)}`, { method: 'DELETE' })
