import { request } from '@/shared/api/http'
import type { ApplicationForm, ApplicationFormPayload } from '@/features/applications/types'
import type { Page } from '@/shared/api/types'

export interface FormListParams {
  page?: number
  size?: number
}

const base = (formId: string) => `/api/forms/${encodeURIComponent(formId)}`

export const getForms = (params?: FormListParams, signal?: AbortSignal) =>
  request<Page<ApplicationForm>>('/api/forms', { query: { ...params }, signal })

export const createForm = (body: ApplicationFormPayload) =>
  request<ApplicationForm>('/api/forms', { method: 'POST', body })

export const getForm = (formId: string, signal?: AbortSignal) => request<ApplicationForm>(base(formId), { signal })

export const updateForm = (formId: string, body: ApplicationFormPayload) =>
  request<ApplicationForm>(base(formId), { method: 'PUT', body })

export const deleteForm = (formId: string) => request<void>(base(formId), { method: 'DELETE' })
