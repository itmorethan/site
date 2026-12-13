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

export interface Team {
  id: string
  name: string
  company: Company
  teamlead: PersonSummary
}

export interface VacancySummary {
  id: string
  title: string
  status: VacancyStatus
}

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

export interface LeaderboardEntry {
  applicationId: string
  candidate: PersonSummary
  resumeId: string
  formId: string
  status: ApplicationStatus
  score: number
  scoreMetrics: ScoreMetrics | null
}

export interface HiringStatistics {
  from: string
  to: string
  openVacancies: number
  closedVacancies: number
  applications: {
    total: number
    byStatus: Partial<Record<ApplicationStatus, number>>
  }
}

export interface ActivityMetrics {
  countOpenedPr: number
  countClosedPr: number
  countReviewedPr: number
  countCommits: number
}

export interface ProductivityPoint extends ActivityMetrics {
  periodStart: string
}

export interface PersonStatistics {
  person: PersonSummary
  totals: ActivityMetrics
  points: ProductivityPoint[]
  granularity: Granularity
}

export interface Task {
  id: string
  name: string
  description: string | null
  timeLimit: number
  memoryLimit: number
  author: PersonSummary
}

export interface TestCase {
  id: string
  taskId: string
  input: string
  output: string
  hidden: boolean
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

export interface InterviewFeedback {
  id: string
  review: string
  score: number
  decision: InterviewDecision
}

export interface Interview {
  id: string
  applicationId: string | null
  candidate: PersonSummary
  teamlead: PersonSummary
  vacancy: VacancySummary
  scheduledStart: string
  scheduledEnd: string
  extendedMinutes: number
  status: InterviewStatus
  languageId: string | null
  startedAt: string | null
  endedAt: string | null
  recordingStatus: RecordingStatus
  hasRecording?: boolean
  feedback?: InterviewFeedback | null
}

export interface LiveSession {
  interviewId: string
  role: ParticipantRole
  mediaServerUrl: string
  mediaToken: string
  editorWebsocketUrl: string
  endsAt: string
  extension: { minMinutes: number; remainingMinutes: number } | null
}

export interface InterviewParticipant {
  person: PersonSummary
  role: ParticipantRole
  firstJoinedAt: string | null
  lastLeftAt: string | null
}

export interface InterviewCode {
  interviewId: string
  languageId: string | null
  code: string
}

export interface Language {
  id: string
  name: string
  version: string
  sourceFilename?: string
  compileCommand?: string | null
  runCommand?: string
}
