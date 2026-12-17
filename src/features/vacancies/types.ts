import type {
  ApplicationStatus,
  Company,
  PersonSummary,
  Skill,
  TeamSummary,
  VacancyStatus,
} from '@/shared/api/types'
import type { ScoreMetrics } from '@/features/applications/types'

export interface VacancyListItem {
  id: string
  title: string
  summary: string | null
  city: string | null
  salaryFrom: number | null
  salaryTo: number | null
  experienceFrom: number | null
  experienceTo: number | null
  skillIds: string[]
  status: VacancyStatus
  createdAt: string
  companyId: string
  companyName: string
}

export interface Vacancy {
  id: string
  title: string
  summary: string | null
  description: string
  team: TeamSummary
  company: Company
  city: string | null
  status: VacancyStatus
  salaryFrom: number | null
  salaryTo: number | null
  experienceFrom: number | null
  experienceTo: number | null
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
