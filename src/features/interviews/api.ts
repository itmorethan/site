import { request } from '@/shared/api/http'
import type { Interview, InterviewCode, InterviewFeedback, InterviewParticipant, LiveSession } from '@/features/interviews/types'
import type { InterviewDecision, Language, Page } from '@/shared/api/types'

export interface ScheduleInterviewPayload {
  applicationId: string
  scheduledStart: string
  scheduledEnd: string
}

export interface InterviewFeedbackPayload {
  review: string
  score: number
  decision: InterviewDecision
}

const base = (interviewId: string) => `/api/interviews/${encodeURIComponent(interviewId)}`

export const getInterviews = (signal?: AbortSignal) => request<Page<Interview>>('/api/interviews?page=0&size=50', { signal })

export const getInterview = (interviewId: string, signal?: AbortSignal) => request<Interview>(base(interviewId), { signal })

export const scheduleInterview = (body: ScheduleInterviewPayload) =>
  request<Interview>('/api/interviews', { method: 'POST', body })

export const getInterviewFeedback = (interviewId: string, signal?: AbortSignal) =>
  request<InterviewFeedback>(`${base(interviewId)}/feedback`, { signal })

export const saveInterviewFeedback = (interviewId: string, body: InterviewFeedbackPayload) =>
  request<InterviewFeedback>(`${base(interviewId)}/feedback`, { method: 'PUT', body })

export const connect = (interviewId: string) => request<LiveSession>(`${base(interviewId)}/connections`, { method: 'POST' })

export const extend = (interviewId: string, minutes: number) =>
  request<Interview>(`${base(interviewId)}/extensions`, { method: 'POST', body: { minutes } })

export const updateStatus = (interviewId: string, status: 'COMPLETED' | 'CANCELLED') =>
  request<Interview>(`${base(interviewId)}/status`, { method: 'PUT', body: { status } })

export const getParticipants = (interviewId: string, signal?: AbortSignal) =>
  request<InterviewParticipant[]>(`${base(interviewId)}/participants`, { signal })

export const inviteParticipant = (interviewId: string, personId: string) =>
  request<InterviewParticipant>(`${base(interviewId)}/participants/${encodeURIComponent(personId)}`, { method: 'PUT' })

export const removeParticipant = (interviewId: string, personId: string) =>
  request<void>(`${base(interviewId)}/participants/${encodeURIComponent(personId)}`, { method: 'DELETE' })

export const getCode = (interviewId: string, signal?: AbortSignal) => request<InterviewCode>(`${base(interviewId)}/code`, { signal })

export const recordingUrl = (interviewId: string) => `${base(interviewId)}/recording`

export const getLanguages = (signal?: AbortSignal) => request<Language[]>('/api/languages', { signal })
