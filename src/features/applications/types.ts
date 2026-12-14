import type { ApplicationStatus, PersonSummary, WorkFormat } from '@/shared/api/types'

export interface Resume {
  id: string
  filename: string
}

export interface ApplicationForm {
  id: string
  university: string | null
  motivation: string | null
  petProjects: string | null
  jobExp: string | null
  workFormat: WorkFormat | null
  skillIds: string[]
}

export interface ApplicationFormPayload {
  university: string | null
  motivation: string | null
  petProjects: string | null
  jobExp: string | null
  workFormat: WorkFormat | null
  skillIds: string[]
}

export interface ApplicationContestResult {
  contestId: string
  contestName: string
  totalTasks: number
  tasksSolved: number
  submissionsCount: number
  aiScoreAverage: number | null
  score: number
}

export interface Application {
  id: string
  candidateId: string
  vacancyId: string
  resume: Resume
  form: ApplicationForm
  status: ApplicationStatus
  contestResults: ApplicationContestResult[]
}

export interface ScoreMetrics {
  motivation: number
  softSkills: number
  petProjects: number
  jobExp: number
  hardSkills: number
  workFormat: number
}

export interface ApplicationReview extends ScoreMetrics {
  id: string
  applicationId: string
  hr: PersonSummary
}
