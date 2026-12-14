import type {
  InterviewDecision,
  InterviewStatus,
  ParticipantRole,
  PersonSummary,
  RecordingStatus,
  VacancySummary,
} from '@/shared/api/types'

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
