import { request } from '@/shared/api/http'
import type { Skill } from '@/shared/api/types'

export interface SkillPayload {
  name: string
  description: string | null
}

const base = (skillId: string) => `/api/skills/${encodeURIComponent(skillId)}`

export const getSkills = (search?: string, signal?: AbortSignal) =>
  request<Skill[]>('/api/skills', { query: { search }, signal })

export const getSkill = (skillId: string, signal?: AbortSignal) => request<Skill>(base(skillId), { signal })

export const createSkill = (body: SkillPayload) => request<Skill>('/api/skills', { method: 'POST', body })

export const updateSkill = (skillId: string, body: SkillPayload) => request<Skill>(base(skillId), { method: 'PUT', body })

export const deleteSkill = (skillId: string) => request<void>(base(skillId), { method: 'DELETE' })
