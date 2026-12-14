import { request } from '@/shared/api/http'
import type { Task, TestCase } from '@/features/tasks/types'
import type { Page, SortDirection } from '@/shared/api/types'

export interface TaskFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  search?: string
  authorId?: string
}

export interface TaskPayload {
  name: string
  description: string | null
  timeLimit: number
  memoryLimit: number
}

export interface TestCasePayload {
  input: string
  output: string
  hidden: boolean
}

const base = (taskId: string) => `/api/tasks/${encodeURIComponent(taskId)}`

export const getTasks = (filter?: TaskFilter, signal?: AbortSignal) =>
  request<Page<Task>>('/api/tasks', { query: { ...filter }, signal })

export const getTask = (taskId: string, signal?: AbortSignal) => request<Task>(base(taskId), { signal })

export const createTask = (body: TaskPayload) => request<Task>('/api/tasks', { method: 'POST', body })

export const updateTask = (taskId: string, body: TaskPayload) => request<Task>(base(taskId), { method: 'PUT', body })

export const deleteTask = (taskId: string) => request<void>(base(taskId), { method: 'DELETE' })

export const getTaskTests = (taskId: string, signal?: AbortSignal) =>
  request<TestCase[]>(`${base(taskId)}/tests`, { signal })

export const createTaskTest = (taskId: string, body: TestCasePayload) =>
  request<TestCase>(`${base(taskId)}/tests`, { method: 'POST', body })

export const updateTaskTest = (taskId: string, testId: string, body: TestCasePayload) =>
  request<TestCase>(`${base(taskId)}/tests/${encodeURIComponent(testId)}`, { method: 'PUT', body })

export const deleteTaskTest = (taskId: string, testId: string) =>
  request<void>(`${base(taskId)}/tests/${encodeURIComponent(testId)}`, { method: 'DELETE' })

export const replaceTaskTestsZip = (taskId: string, file: File) =>
  request<TestCase[]>(`${base(taskId)}/tests`, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': 'application/zip' },
  })
