export type Role = 'CANDIDATE' | 'HR' | 'TEAM_LEAD' | 'DEVELOPER' | 'MANAGER' | 'ADMIN'
export type InterviewStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'
export type InterviewDecision = 'HIRE' | 'NO_HIRE' | 'NEXT_STAGE'
export type RecordingStatus = 'NONE' | 'STARTING' | 'RECORDING' | 'PROCESSING' | 'AVAILABLE' | 'FAILED' | 'EXPIRED'
export type ParticipantRole = 'CANDIDATE' | 'INTERVIEWER' | 'MEMBER'
export type VacancyStatus = 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVE'
export type WorkFormat = 'OFFICE' | 'DISTANT' | 'HYBRID'
export type ApplicationStatus = 'NEW' | 'REVIEW' | 'CONTEST' | 'INTERVIEW' | 'OFFER' | 'REJECTED'
export type SubmissionStatus = 'QUEUED' | 'RUNNING' | 'FINISHED' | 'FAILED'
export type SubmissionVerdict =
  | 'OK'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT'
  | 'MEMORY_LIMIT'
  | 'RUNTIME_ERROR'
  | 'COMPILATION_ERROR'
export type Granularity = 'DAY' | 'WEEK' | 'MONTH'
export type SortDirection = 'asc' | 'desc'

export interface Page<T> {
  page: number
  size: number
  totalElements: number
  totalPages: number
  content: T[]
}

export interface Company {
  id: string
  name: string
  creationDate: string
}

export interface TeamSummary {
  id: string
  name: string
}

export interface Person {
  id: string
  name: string
  email: string
  role: Role
  company?: Company | null
  team?: TeamSummary | null
  githubUsername?: string | null
}

export interface PersonSummary {
  id: string
  name: string
  role: Role
}

export interface Skill {
  id: string
  name: string
  description: string | null
}

export interface Language {
  id: string
  name: string
  version: string
  sourceFilename?: string
  compileCommand?: string | null
  runCommand?: string
}

export interface VacancySummary {
  id: string
  title: string
  status: VacancyStatus
}
