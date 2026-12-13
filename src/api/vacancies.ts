import { request } from './http'
import type { Contest, Page, SortDirection, Vacancy, VacancyListItem, VacancyStatus } from './types'

export interface VacancyFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  search?: string
  skillIds?: string[]
  city?: string
  minSalary?: number | null
  status?: VacancyStatus | ''
  companyId?: string
  teamId?: string
}

const base = (vacancyId: string) => `/api/vacancies/${encodeURIComponent(vacancyId)}`

export const getVacancies = (filter?: VacancyFilter, signal?: AbortSignal) =>
  request<Page<VacancyListItem>>('/api/vacancies', { query: { ...filter }, signal })

export const getVacancy = (vacancyId: string, signal?: AbortSignal) => request<Vacancy>(base(vacancyId), { signal })

export const getVacancyContests = (vacancyId: string, signal?: AbortSignal) =>
  request<Contest[]>(`${base(vacancyId)}/contests`, { signal })
