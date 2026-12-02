import { request } from './http'
import type { Interview, InterviewCode, InterviewParticipant, Language, LiveSession, Page } from './types'

const base = (interviewId: string) => `/api/interviews/${encodeURIComponent(interviewId)}`

export const getInterviews = () => request<Page<Interview>>('/api/interviews?page=0&size=50')

export const getInterview = (interviewId: string) => request<Interview>(base(interviewId))

export const connect = (interviewId: string) => request<LiveSession>(`${base(interviewId)}/connections`, { method: 'POST' })

export const extend = (interviewId: string, minutes: number) =>
  request<Interview>(`${base(interviewId)}/extensions`, { method: 'POST', body: { minutes } })

export const updateStatus = (interviewId: string, status: 'COMPLETED' | 'CANCELLED') =>
  request<Interview>(`${base(interviewId)}/status`, { method: 'PUT', body: { status } })

export const getParticipants = (interviewId: string) => request<InterviewParticipant[]>(`${base(interviewId)}/participants`)

export const inviteParticipant = (interviewId: string, personId: string) =>
  request<InterviewParticipant>(`${base(interviewId)}/participants/${encodeURIComponent(personId)}`, { method: 'PUT' })

export const removeParticipant = (interviewId: string, personId: string) =>
  request<void>(`${base(interviewId)}/participants/${encodeURIComponent(personId)}`, { method: 'DELETE' })

export const getCode = (interviewId: string) => request<InterviewCode>(`${base(interviewId)}/code`)

export const recordingUrl = (interviewId: string) => `${base(interviewId)}/recording`

export const getLanguages = () => request<Language[]>('/api/languages')
