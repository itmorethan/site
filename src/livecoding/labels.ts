import type { Interview, ParticipantRole, RecordingStatus } from '@/api/types'
import type { BadgeTone } from '@/components/ui'
import type { ClosedReason } from './protocol'

export const recordingLabel: Record<RecordingStatus, string> = {
  NONE: 'не начата',
  STARTING: 'запускается',
  RECORDING: 'идёт запись',
  PROCESSING: 'обрабатывается',
  AVAILABLE: 'доступна',
  FAILED: 'ошибка записи',
  EXPIRED: 'удалена',
}

export const recordingTone: Record<RecordingStatus, BadgeTone> = {
  NONE: 'neutral',
  STARTING: 'info',
  RECORDING: 'accent',
  PROCESSING: 'warning',
  AVAILABLE: 'success',
  FAILED: 'danger',
  EXPIRED: 'neutral',
}

export const roleLabel: Record<ParticipantRole | 'RECORDER', string> = {
  CANDIDATE: 'кандидат',
  INTERVIEWER: 'интервьюер',
  MEMBER: 'участник',
  RECORDER: 'запись',
}

export const closedLabel: Record<ClosedReason, string> = {
  COMPLETED: 'Интервью завершено.',
  CANCELLED: 'Интервью отменено.',
  TIME_IS_OVER: 'Время интервью истекло.',
  REMOVED: 'Вас удалили из интервью.',
}

export function statusLabel(interview: Interview): string {
  if (interview.status === 'COMPLETED') return 'завершено'
  if (interview.status === 'CANCELLED') return 'отменено'
  return interview.endedAt ? 'время истекло' : 'запланировано'
}

export function statusTone(interview: Interview): BadgeTone {
  if (interview.status === 'COMPLETED') return 'success'
  if (interview.status === 'CANCELLED') return 'danger'
  return interview.endedAt ? 'warning' : 'info'
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
}
