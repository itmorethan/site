import { request } from './http'
import type { Application, ApplicationFormPayload, ApplicationStatus, Page, SortDirection } from './types'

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
