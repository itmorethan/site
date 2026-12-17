import { request } from '@/shared/api/http'
import type { Resume } from '@/features/applications/types'
import type { Page } from '@/shared/api/types'

export interface ResumeListParams {
  page?: number
  size?: number
}

const base = (resumeId: string) => `/api/resumes/${encodeURIComponent(resumeId)}`

function toFormData(file: File): FormData {
  const data = new FormData()
  data.append('file', file)
  return data
}

export const getResumes = (params?: ResumeListParams, signal?: AbortSignal) =>
  request<Page<Resume>>('/api/resumes', { query: { ...params }, signal })

export const uploadResume = (file: File) => request<Resume>('/api/resumes', { method: 'POST', body: toFormData(file) })

export const updateResume = (resumeId: string, file: File) =>
  request<Resume>(base(resumeId), { method: 'PUT', body: toFormData(file) })

export const deleteResume = (resumeId: string) => request<void>(base(resumeId), { method: 'DELETE' })

export const getResume = (resumeId: string, signal?: AbortSignal) => request<Resume>(base(resumeId), { signal })

export const downloadResume = (resumeId: string, signal?: AbortSignal) =>
  request<Blob>(`${base(resumeId)}/content`, { responseType: 'blob', signal })
