import { request } from './http'
import type { Skill } from './types'

export const getSkills = (search?: string, signal?: AbortSignal) =>
  request<Skill[]>('/api/skills', { query: { search }, signal })
