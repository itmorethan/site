import type {
  ApplicationStatus,
  InterviewDecision,
  SubmissionStatus,
  SubmissionVerdict,
  VacancyStatus,
  WorkFormat,
} from '@/api/types'
import type { BadgeTone } from '@/components/ui'

const salaryFormatter = new Intl.NumberFormat('ru-RU')

export function formatSalary(salary: number | null | undefined): string {
  if (salary === null || salary === undefined) return 'Зарплата не указана'
  return `от ${salaryFormatter.format(salary)} ₽`
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('ru-RU', { dateStyle: 'medium' })
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
}

export function formatIsoDuration(iso: string): string {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso)
  if (!match) return iso
  const hours = Number(match[1] ?? 0)
  const minutes = Number(match[2] ?? 0)
  const parts: string[] = []
  if (hours) parts.push(`${hours} ч`)
  if (minutes) parts.push(`${minutes} мин`)
  return parts.length ? parts.join(' ') : iso
}

export const vacancyStatusLabel: Record<VacancyStatus, string> = {
  DRAFT: 'Черновик',
  OPEN: 'Открыта',
  CLOSED: 'Закрыта',
  ARCHIVE: 'В архиве',
}

export const vacancyStatusTone: Record<VacancyStatus, BadgeTone> = {
  DRAFT: 'neutral',
  OPEN: 'success',
  CLOSED: 'warning',
  ARCHIVE: 'neutral',
}

export const workFormatLabel: Record<WorkFormat, string> = {
  OFFICE: 'Офис',
  DISTANT: 'Удалённо',
  HYBRID: 'Гибрид',
}

export const applicationStatusLabel: Record<ApplicationStatus, string> = {
  NEW: 'Новый',
  REVIEW: 'На рассмотрении',
  CONTEST: 'Контест',
  INTERVIEW: 'Интервью',
  OFFER: 'Оффер',
  REJECTED: 'Отказ',
}

export const applicationStatusTone: Record<ApplicationStatus, BadgeTone> = {
  NEW: 'info',
  REVIEW: 'warning',
  CONTEST: 'accent',
  INTERVIEW: 'info',
  OFFER: 'success',
  REJECTED: 'danger',
}

export const submissionStatusLabel: Record<SubmissionStatus, string> = {
  QUEUED: 'В очереди',
  RUNNING: 'Проверяется',
  FINISHED: 'Проверено',
  FAILED: 'Ошибка проверки',
}

export const submissionStatusTone: Record<SubmissionStatus, BadgeTone> = {
  QUEUED: 'neutral',
  RUNNING: 'info',
  FINISHED: 'success',
  FAILED: 'danger',
}

export const submissionVerdictLabel: Record<SubmissionVerdict, string> = {
  OK: 'OK',
  WRONG_ANSWER: 'Wrong Answer',
  TIME_LIMIT: 'Time Limit',
  MEMORY_LIMIT: 'Memory Limit',
  RUNTIME_ERROR: 'Runtime Error',
  COMPILATION_ERROR: 'Compilation Error',
}

export const submissionVerdictTone: Record<SubmissionVerdict, BadgeTone> = {
  OK: 'success',
  WRONG_ANSWER: 'danger',
  TIME_LIMIT: 'warning',
  MEMORY_LIMIT: 'warning',
  RUNTIME_ERROR: 'danger',
  COMPILATION_ERROR: 'danger',
}

export const interviewDecisionLabel: Record<InterviewDecision, string> = {
  HIRE: 'Нанять',
  NO_HIRE: 'Не нанимать',
  NEXT_STAGE: 'Следующий этап',
}

export const interviewDecisionTone: Record<InterviewDecision, BadgeTone> = {
  HIRE: 'success',
  NO_HIRE: 'danger',
  NEXT_STAGE: 'info',
}
