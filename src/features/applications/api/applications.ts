import { request } from '@/shared/api/http'
import type { Application, ApplicationFormPayload, ApplicationReview, ScoreMetrics } from '@/features/applications/types'
import type { ApplicationStatus, Page, Person, SortDirection } from '@/shared/api/types'

export interface ApplicationFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  vacancyId?: string
  teamId?: string
  candidateId?: string
  status?: ApplicationStatus | ''
}

export interface ApplicationCreatePayload {
  vacancyId: string
  resumeId: string
  formId?: string
  form?: ApplicationFormPayload
  personalDataConsent: boolean
}

const base = (applicationId: string) => `/api/applications/${encodeURIComponent(applicationId)}`

export const getApplications = (filter?: ApplicationFilter, signal?: AbortSignal) =>
  request<Page<Application>>('/api/applications', { query: { ...filter }, signal })

export const getApplication = (applicationId: string, signal?: AbortSignal) =>
  request<Application>(base(applicationId), { signal })

export const createApplication = (body: ApplicationCreatePayload) =>
  request<Application>('/api/applications', { method: 'POST', body })

export const updateApplicationStatus = (applicationId: string, status: ApplicationStatus) =>
  request<void>(`${base(applicationId)}/status`, { method: 'PUT', body: { status } })

export const hireCandidate = (applicationId: string, closeVacancy: boolean) =>
  request<Person>(`${base(applicationId)}/employment`, { method: 'PUT', body: { closeVacancy } })

export const takeNextApplication = () => request<Application | undefined>('/api/applications/next')

export const getApplicationScore = (applicationId: string, signal?: AbortSignal) =>
  request<ScoreMetrics>(`${base(applicationId)}/score`, { signal })

export const getApplicationReviews = (applicationId: string, signal?: AbortSignal) =>
  request<ApplicationReview[]>(`${base(applicationId)}/responses`, { signal })

export const createApplicationReview = (applicationId: string, body: ScoreMetrics) =>
  request<ApplicationReview>(`${base(applicationId)}/responses`, { method: 'POST', body })

export const updateApplicationReview = (applicationId: string, responseId: string, body: ScoreMetrics) =>
  request<ApplicationReview>(`${base(applicationId)}/responses/${encodeURIComponent(responseId)}`, {
    method: 'PUT',
    body,
  })

export const deleteApplicationReview = (applicationId: string, responseId: string) =>
  request<void>(`${base(applicationId)}/responses/${encodeURIComponent(responseId)}`, { method: 'DELETE' })
