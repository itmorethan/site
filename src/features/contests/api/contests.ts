import { request } from '@/shared/api/http'
import type { Contest, ContestAttempt } from '@/features/contests/types'
import type { Task } from '@/features/tasks/types'
import type { Page } from '@/shared/api/types'

export interface ContestFilter {
  page?: number
  size?: number
  vacancyId?: string
  companyId?: string
}

export interface ContestPayload {
  name: string
  duration: string
  maxAttempts: number
  companyId?: string
}

const base = (contestId: string) => `/api/contests/${encodeURIComponent(contestId)}`

export const getContests = (filter?: ContestFilter, signal?: AbortSignal) =>
  request<Page<Contest>>('/api/contests', { query: { ...filter }, signal })

export const getContest = (contestId: string, signal?: AbortSignal) => request<Contest>(base(contestId), { signal })

export const createContest = (body: ContestPayload) => request<Contest>('/api/contests', { method: 'POST', body })

export const updateContest = (contestId: string, body: ContestPayload) =>
  request<Contest>(base(contestId), { method: 'PUT', body })

export const deleteContest = (contestId: string) => request<void>(base(contestId), { method: 'DELETE' })

export const getContestTasks = (contestId: string, signal?: AbortSignal) =>
  request<Task[]>(`${base(contestId)}/tasks`, { signal })

export const addTaskToContest = (contestId: string, taskId: string, maxAttempts: number) =>
  request<void>(`${base(contestId)}/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PUT',
    body: { maxAttempts },
  })

export const removeTaskFromContest = (contestId: string, taskId: string) =>
  request<void>(`${base(contestId)}/tasks/${encodeURIComponent(taskId)}`, { method: 'DELETE' })

export const getContestAttempts = (contestId: string, personId?: string, signal?: AbortSignal) =>
  request<ContestAttempt[]>(`${base(contestId)}/attempts`, { query: { personId }, signal })

export const startContestAttempt = (contestId: string) =>
  request<ContestAttempt>(`${base(contestId)}/attempts`, { method: 'POST' })

export const finishContestAttempt = (contestId: string, attemptId: string) =>
  request<ContestAttempt>(`${base(contestId)}/attempts/${encodeURIComponent(attemptId)}/finish`, {
    method: 'POST',
  })
