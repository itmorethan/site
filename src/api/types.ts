export type Role = 'CANDIDATE' | 'HR' | 'TEAM_LEAD' | 'DEVELOPER' | 'MANAGER' | 'ADMIN'
export type InterviewStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'
export type RecordingStatus = 'NONE' | 'STARTING' | 'RECORDING' | 'PROCESSING' | 'AVAILABLE' | 'FAILED' | 'EXPIRED'
export type ParticipantRole = 'CANDIDATE' | 'INTERVIEWER' | 'MEMBER'

export interface Person {
  id: string
  name: string
  email: string
  role: Role
}

export interface PersonSummary {
  id: string
  name: string
  role: Role
}

export interface Interview {
  id: string
  applicationId: string | null
  candidate: PersonSummary
  teamlead: PersonSummary
  vacancy: { id: string; title: string; status: string }
  scheduledStart: string
  scheduledEnd: string
  extendedMinutes: number
  status: InterviewStatus
  languageId: string | null
  startedAt: string | null
  endedAt: string | null
  recordingStatus: RecordingStatus
}

export interface Page<T> {
  content: T[]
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
}
