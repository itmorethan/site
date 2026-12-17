import type { Person, Role } from '@/shared/api/types'

export const ROLES = {
  ALL: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'DEVELOPER', 'MANAGER', 'ADMIN'] as Role[],
  STAFF: ['HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'] as Role[],
  RECRUITERS: ['HR', 'TEAM_LEAD', 'ADMIN'] as Role[],
  HR_OR_ADMIN: ['HR', 'ADMIN'] as Role[],
  LEAD_OR_ADMIN: ['TEAM_LEAD', 'ADMIN'] as Role[],
  VACANCIES: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'] as Role[],
  APPLICATIONS: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'] as Role[],
  TEAMS: ['HR', 'TEAM_LEAD', 'DEVELOPER', 'MANAGER', 'ADMIN'] as Role[],
  ANALYTICS_SELF: ['DEVELOPER', 'TEAM_LEAD', 'MANAGER', 'ADMIN'] as Role[],
  ANALYTICS_OTHERS: ['TEAM_LEAD', 'MANAGER', 'ADMIN'] as Role[],
  INTERVIEW_ROOM: ['CANDIDATE', 'DEVELOPER', 'TEAM_LEAD', 'ADMIN'] as Role[],
  INTERVIEW_FEEDBACK_VIEW: ['CANDIDATE', 'HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'] as Role[],
  GITHUB: ['DEVELOPER', 'TEAM_LEAD'] as Role[],
} as const

type RoleSubject = Role | Person | null | undefined

function extractRole(subject: RoleSubject): Role | null {
  if (!subject) return null
  return typeof subject === 'string' ? subject : subject.role
}

export function hasRole(subject: RoleSubject, allowed: readonly Role[]): boolean {
  const role = extractRole(subject)
  return role !== null && allowed.includes(role)
}

export const can = {
  isAdmin: (s: RoleSubject) => extractRole(s) === 'ADMIN',
  isCandidate: (s: RoleSubject) => extractRole(s) === 'CANDIDATE',
  isHr: (s: RoleSubject) => extractRole(s) === 'HR',
  isTeamLead: (s: RoleSubject) => extractRole(s) === 'TEAM_LEAD',
  isStaff: (s: RoleSubject) => hasRole(s, ROLES.STAFF),

  createVacancy: (s: RoleSubject) => extractRole(s) === 'TEAM_LEAD',
  viewVacancyLeaderboard: (s: RoleSubject) => hasRole(s, ROLES.RECRUITERS),

  viewApplicationScoring: (s: RoleSubject) => hasRole(s, ROLES.RECRUITERS),
  changeApplicationStatus: (s: RoleSubject) => hasRole(s, ROLES.RECRUITERS),
  downloadApplicationResume: (s: RoleSubject) => hasRole(s, ROLES.APPLICATIONS),
  hireCandidate: (s: RoleSubject) => hasRole(s, ROLES.HR_OR_ADMIN),
  deleteApplicationReview: (s: RoleSubject) => hasRole(s, ROLES.HR_OR_ADMIN),

  manageContests: (s: RoleSubject) => hasRole(s, ROLES.LEAD_OR_ADMIN),
  manageContestAttempt: (s: RoleSubject) => hasRole(s, ['CANDIDATE', 'ADMIN']),
  manageTasks: (s: RoleSubject) => hasRole(s, ROLES.LEAD_OR_ADMIN),

  joinInterviewRoom: (s: RoleSubject) => hasRole(s, ROLES.INTERVIEW_ROOM),
  scheduleInterview: (s: RoleSubject) => hasRole(s, ROLES.LEAD_OR_ADMIN),
  viewInterviewFeedback: (s: RoleSubject) => hasRole(s, ROLES.INTERVIEW_FEEDBACK_VIEW),
  editInterviewFeedback: (s: RoleSubject) => hasRole(s, ROLES.LEAD_OR_ADMIN),
  viewInterviewResults: (s: RoleSubject) => hasRole(s, ROLES.RECRUITERS),

  viewTeamMembers: (s: RoleSubject) => hasRole(s, ROLES.STAFF),
  manageTeams: (s: RoleSubject) => hasRole(s, ROLES.HR_OR_ADMIN),
  managePersons: (s: RoleSubject) => hasRole(s, ROLES.HR_OR_ADMIN),
  viewPersonAnalytics: (s: RoleSubject) => hasRole(s, ROLES.ANALYTICS_OTHERS),

  editGithubUsername: (s: RoleSubject) => hasRole(s, ROLES.GITHUB),
  deleteOwnAccount: (s: RoleSubject) => extractRole(s) !== 'ADMIN',
} as const
