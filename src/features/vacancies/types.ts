import type { ApplicationStatus, Company, PersonSummary, Skill, TeamSummary, VacancyStatus } from '@/shared/api/types'
import type { ScoreMetrics } from '@/features/applications/types'

export interface VacancyListItem {
  id: string
  title: string
  city: string | null
  salary: number | null
  status: VacancyStatus
  createdAt: string
  companyId: string
  companyName: string
}

export interface Vacancy {
  id: string
  title: string
  description: string
  team: TeamSummary
  company: Company
  city: string | null
  status: VacancyStatus
  salary: number | null
  skills: Skill[]
  createdAt: string
  closedAt: string | null
}

export interface LeaderboardEntry {
  applicationId: string
  candidate: PersonSummary
  resumeId: string
  formId: string
  status: ApplicationStatus
  score: number
  scoreMetrics: ScoreMetrics | null
}
