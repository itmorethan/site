import type { HiringAnalyticsQuery, PersonAnalyticsQuery } from '@/features/analytics/api'
import type { ApplicationFilter } from '@/features/applications/api/applications'
import type { CompanyFilter } from '@/features/catalogs/api/companies'
import type { ContestFilter } from '@/features/contests/api/contests'
import type { NotificationFilter } from '@/features/notifications/types'
import type { PersonFilter } from '@/features/persons/api'
import type { SubmissionFilter } from '@/features/contests/api/submissions'
import type { TaskFilter } from '@/features/tasks/api'
import type { TeamFilter } from '@/features/teams/api'
import type { Role } from '@/shared/api/types'
import type { LeaderboardFilter, VacancyFilter } from '@/features/vacancies/api'

export const catalogKeys = {
  skills: ['skills'] as const,
  companiesAll: ['companies'] as const,
  companies: (filter?: CompanyFilter) => ['companies', filter ?? {}] as const,
  languages: ['languages'] as const,
}

export const vacancyKeys = {
  all: ['vacancies'] as const,
  list: (filter: VacancyFilter) => ['vacancies', 'list', filter] as const,
  detail: (id: string) => ['vacancies', id] as const,
  contests: (id: string) => ['vacancies', id, 'contests'] as const,
  leaderboard: (id: string, filter: LeaderboardFilter) => ['vacancies', id, 'leaderboard', filter] as const,
}

export const applicationKeys = {
  all: ['applications'] as const,
  list: (filter: ApplicationFilter) => ['applications', 'list', filter] as const,
  detail: (id: string) => ['applications', id] as const,
  score: (id: string) => ['applications', id, 'score'] as const,
  reviews: (id: string) => ['applications', id, 'responses'] as const,
}

export const candidateDocKeys = {
  resumesAll: ['candidate-resumes'] as const,
  resumes: (personId: string) => ['candidate-resumes', personId] as const,
  formsAll: ['candidate-forms'] as const,
  forms: (personId: string) => ['candidate-forms', personId] as const,
}

export const contestKeys = {
  all: ['contests'] as const,
  list: (filter: ContestFilter) => ['contests', 'list', filter] as const,
  detail: (id: string) => ['contests', id] as const,
  tasks: (id: string) => ['contests', id, 'tasks'] as const,
  attemptsAll: (id: string) => ['contests', id, 'attempts'] as const,
  attempts: (id: string, personId?: string) => ['contests', id, 'attempts', personId ?? ''] as const,
}

export const taskKeys = {
  all: ['tasks'] as const,
  list: (filter: TaskFilter) => ['tasks', 'list', filter] as const,
  detail: (id: string) => ['tasks', id] as const,
  tests: (id: string) => ['tasks', id, 'tests'] as const,
}

export const submissionKeys = {
  all: ['submissions'] as const,
  list: (filter: SubmissionFilter) => ['submissions', 'list', filter] as const,
  detail: (id: string) => ['submissions', id] as const,
  source: (id: string) => ['submissions', id, 'source'] as const,
}

export const interviewKeys = {
  all: ['interviews'] as const,
  detail: (id: string) => ['interviews', id] as const,
  participants: (id: string) => ['interviews', id, 'participants'] as const,
  code: (id: string) => ['interviews', id, 'code'] as const,
  feedback: (id: string) => ['interviews', id, 'feedback'] as const,
}

export const teamKeys = {
  all: ['teams'] as const,
  list: (filter: TeamFilter) => ['teams', 'list', filter] as const,
  detail: (id: string) => ['teams', id] as const,
  members: (id: string, role?: Role | '') => ['teams', id, 'members', role ?? ''] as const,
}

export const personKeys = {
  all: ['persons'] as const,
  list: (filter: PersonFilter) => ['persons', 'list', filter] as const,
  detail: (id: string) => ['persons', id] as const,
}

export const analyticsKeys = {
  hiring: (query: HiringAnalyticsQuery) => ['analytics', 'hiring', query] as const,
  person: (personId: string, query: PersonAnalyticsQuery) => ['analytics', 'person', personId, query] as const,
}

export const clusterKeys = {
  runnerServers: ['runner-servers'] as const,
}

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (filter: NotificationFilter = {}) => ['notifications', 'list', filter] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
}
