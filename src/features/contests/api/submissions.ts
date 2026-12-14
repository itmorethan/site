import { request } from '@/shared/api/http'
import type { Submission } from '@/features/contests/types'
import type { Page, SubmissionStatus } from '@/shared/api/types'

export interface SubmissionFilter {
  page?: number
  size?: number
  contestId?: string
  contestAttemptId?: string
  taskId?: string
  senderId?: string
  status?: SubmissionStatus | ''
}

export interface SubmissionCreatePayload {
  contestId: string
  taskId: string
  languageId: string
  sourceCode: string
}

const base = (submissionId: string) => `/api/submissions/${encodeURIComponent(submissionId)}`

export const getSubmissions = (filter?: SubmissionFilter, signal?: AbortSignal) =>
  request<Page<Submission>>('/api/submissions', { query: { ...filter }, signal })

export const createSubmission = (body: SubmissionCreatePayload) =>
  request<Submission>('/api/submissions', { method: 'POST', body })

export const getSubmission = (submissionId: string, signal?: AbortSignal) =>
  request<Submission>(base(submissionId), { signal })

export const getSubmissionSource = (submissionId: string, signal?: AbortSignal) =>
  request<string>(`${base(submissionId)}/source`, { responseType: 'text', signal })
