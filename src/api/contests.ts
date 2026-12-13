import { request } from './http'
import type { Contest, Page, SortDirection, Task } from './types'

export interface ContestFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
}

const base = (contestId: string) => `/api/contests/${encodeURIComponent(contestId)}`

export const getContests = (filter?: ContestFilter, signal?: AbortSignal) =>
  request<Page<Contest>>('/api/contests', { query: { ...filter }, signal })

export const getContest = (contestId: string, signal?: AbortSignal) => request<Contest>(base(contestId), { signal })

export const getContestTasks = (contestId: string, signal?: AbortSignal) =>
  request<Task[]>(`${base(contestId)}/tasks`, { signal })
