import { request } from './http'
import type { Contest, Page, SortDirection, Task } from './types'

export interface ContestFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
}

export interface ContestPayload {
  name: string
  scheduledTime: string
  duration: string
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
