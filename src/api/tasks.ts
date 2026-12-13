import { request } from './http'
import type { Task, TestCase } from './types'

const base = (taskId: string) => `/api/tasks/${encodeURIComponent(taskId)}`

export const getTask = (taskId: string, signal?: AbortSignal) => request<Task>(base(taskId), { signal })

export const getTaskTests = (taskId: string, signal?: AbortSignal) =>
  request<TestCase[]>(`${base(taskId)}/tests`, { signal })
