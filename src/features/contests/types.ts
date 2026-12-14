import type { Language, PersonSummary, SubmissionStatus, SubmissionVerdict } from '@/shared/api/types'

export interface Contest {
  id: string
  companyId: string
  name: string
  duration: string
  maxAttempts: number
}

export interface ContestAttempt {
  id: string
  contestId: string
  personId: string
  attemptNumber: number
  startedAt: string
  expiresAt: string
  finishedAt: string | null
  active: boolean
}

export interface SubmissionResult {
  verdict: SubmissionVerdict | null
  executionTime: number | null
  memoryUsed: number | null
}

export interface Submission {
  id: string
  sender: PersonSummary
  contestId: string
  contestAttemptId: string
  taskId: string
  language: Language
  status: SubmissionStatus
  attempt: number
  aiScore: number | null
  submittedAt: string
  result: SubmissionResult | null
}
