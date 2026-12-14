import type { ParticipantRole, RecordingStatus } from '@/shared/api/types'
import type { WireOperation } from './ot/TextOperation'

export interface SelectionRange {
  anchor: number
  head: number
}

export interface RoomParticipant {
  personId: string
  name: string
  role: ParticipantRole
  online: boolean
}

export interface Cursor {
  personId: string
  revision: number
  ranges: SelectionRange[]
}

export interface ServerOperation {
  revision: number
  opId: string
  operation: WireOperation
  authorId: string | null
}

export type ClosedReason = 'COMPLETED' | 'CANCELLED' | 'TIME_IS_OVER' | 'REMOVED'

export type ServerMessage =
  | {
      type: 'room.joined'
      self: { personId: string | null; role: ParticipantRole | 'RECORDER' }
      participants: RoomParticipant[]
      readOnly: boolean
      revision: number
      text: string
      languageId: string | null
      cursors: Cursor[]
      endsAt: string
      recordingStatus: RecordingStatus
    }
  | { type: 'editor.ack'; opId: string; revision: number }
  | ({ type: 'editor.op' } & ServerOperation)
  | { type: 'editor.ops'; ops: ServerOperation[] }
  | { type: 'editor.reset'; revision: number; text: string }
  | { type: 'cursor.update'; from: string; revision: number; ranges: SelectionRange[] }
  | { type: 'editor.language'; from: string; languageId: string }
  | ({ type: 'participant.joined' } & RoomParticipant)
  | { type: 'participant.left'; personId: string }
  | { type: 'participant.missing'; personId: string }
  | { type: 'recording.status'; status: RecordingStatus }
  | { type: 'session.ending'; endsAt: string }
  | { type: 'session.extended'; endsAt: string; minutes: number; remainingMinutes: number }
  | { type: 'editor.closed'; reason: ClosedReason }
  | { type: 'error'; code: string; message: string; opId: string | null }
  | { type: 'pong' }
