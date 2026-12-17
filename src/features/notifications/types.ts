import type { IconName } from '@/shared/ui'

export type NotificationType =
  | 'APPLICATION_STATUS_CHANGED'
  | 'CONTEST_ASSIGNED'
  | 'INTERVIEW_SCHEDULED'
  | 'INTERVIEW_RESCHEDULED'
  | 'INTERVIEW_CANCELLED'
  | 'INTERVIEW_PARTICIPANT_INVITED'
  | 'INTERVIEW_PARTICIPANT_REMOVED'
  | 'INTERVIEW_FEEDBACK_PUBLISHED'
  | 'TEAM_ENROLLED'
  | 'TEAM_MEMBER_ADDED'
  | 'TEAM_MEMBER_TRANSFERRED'
  | 'TEAM_MEMBER_REMOVED'
  | 'VACANCY_CREATED'
  | 'VACANCY_OPENED'
  | 'VACANCY_UPDATED'
  | 'VACANCY_CLOSED'
  | 'VACANCY_ARCHIVED'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string
  link: string
  isRead: boolean
  createdAt: string
}

export interface UnreadCount {
  count: number
}

export interface NotificationFilter {
  page?: number
  size?: number
}

export type NotificationTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral'

export const notificationTypeIcon: Record<NotificationType, IconName> = {
  APPLICATION_STATUS_CHANGED: 'send',
  CONTEST_ASSIGNED: 'code',
  INTERVIEW_SCHEDULED: 'video',
  INTERVIEW_RESCHEDULED: 'calendar',
  INTERVIEW_CANCELLED: 'videoOff',
  INTERVIEW_PARTICIPANT_INVITED: 'video',
  INTERVIEW_PARTICIPANT_REMOVED: 'videoOff',
  INTERVIEW_FEEDBACK_PUBLISHED: 'checkCircle',
  TEAM_ENROLLED: 'team',
  TEAM_MEMBER_ADDED: 'team',
  TEAM_MEMBER_TRANSFERRED: 'team',
  TEAM_MEMBER_REMOVED: 'team',
  VACANCY_CREATED: 'briefcase',
  VACANCY_OPENED: 'briefcase',
  VACANCY_UPDATED: 'briefcase',
  VACANCY_CLOSED: 'briefcase',
  VACANCY_ARCHIVED: 'briefcase',
}

export const notificationTypeTone: Record<NotificationType, NotificationTone> = {
  APPLICATION_STATUS_CHANGED: 'info',
  CONTEST_ASSIGNED: 'info',
  INTERVIEW_SCHEDULED: 'info',
  INTERVIEW_RESCHEDULED: 'warning',
  INTERVIEW_CANCELLED: 'danger',
  INTERVIEW_PARTICIPANT_INVITED: 'info',
  INTERVIEW_PARTICIPANT_REMOVED: 'warning',
  INTERVIEW_FEEDBACK_PUBLISHED: 'success',
  TEAM_ENROLLED: 'success',
  TEAM_MEMBER_ADDED: 'success',
  TEAM_MEMBER_TRANSFERRED: 'info',
  TEAM_MEMBER_REMOVED: 'warning',
  VACANCY_CREATED: 'info',
  VACANCY_OPENED: 'success',
  VACANCY_UPDATED: 'neutral',
  VACANCY_CLOSED: 'warning',
  VACANCY_ARCHIVED: 'neutral',
}
