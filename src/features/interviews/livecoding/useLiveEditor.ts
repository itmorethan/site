import { onBeforeUnmount, reactive, watch, type Ref } from 'vue'
import type { Language, ParticipantRole, RecordingStatus } from '@/shared/api/types'
import { CodeEditor, type RemoteCursor } from './codemirror'
import { EditorClient } from './EditorClient'
import type { ClosedReason, RoomParticipant, SelectionRange, ServerMessage } from './protocol'

export interface LiveEditorState {
  connected: boolean
  joined: boolean
  self: { personId: string | null; role: ParticipantRole | 'RECORDER' } | null
  readOnly: boolean
  participants: RoomParticipant[]
  languageId: string | null
  endsAt: string | null
  recordingStatus: RecordingStatus
  closedReason: ClosedReason | null
  closeCode: number | null
}

interface Options {
  dark: Ref<boolean>
  languages: Ref<Language[]>
  onMessage?: (message: ServerMessage, state: LiveEditorState) => void
}

const CURSOR_COLORS = ['var(--cursor-1)', 'var(--cursor-2)', 'var(--cursor-3)', 'var(--cursor-4)', 'var(--cursor-5)']

function initialState(): LiveEditorState {
  return {
    connected: false,
    joined: false,
    self: null,
    readOnly: true,
    participants: [],
    languageId: null,
    endsAt: null,
    recordingStatus: 'NONE',
    closedReason: null,
    closeCode: null,
  }
}

/** The shared code editor of a room: CodeMirror synchronized through the WebSocket of the live-coding service. */
export function useLiveEditor(options: Options) {
  const state = reactive<LiveEditorState>(initialState())

  const cursors = new Map<string, SelectionRange[]>()
  let editor: CodeEditor | null = null
  let client: EditorClient | null = null
  let cursorTimer: ReturnType<typeof setTimeout> | null = null

  function languageName(languageId: string | null): string | undefined {
    return options.languages.value.find((language) => language.id === languageId)?.name
  }

  /** The same person has the same color for everybody in the room. */
  function colorOf(personId: string): string {
    let hash = 0
    for (const char of personId) hash = (hash * 31 + char.charCodeAt(0)) | 0
    return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length]
  }

  function renderCursors(): void {
    if (!editor || !client) return
    const list: RemoteCursor[] = []
    for (const [personId, ranges] of cursors) {
      const participant = state.participants.find((p) => p.personId === personId)
      if (!participant || personId === state.self?.personId) continue
      list.push({
        personId,
        name: participant.name,
        color: colorOf(personId),
        ranges: ranges.map((range) => ({ anchor: client!.toLocalIndex(range.anchor), head: client!.toLocalIndex(range.head) })),
      })
    }
    editor.setCursors(list)
  }

  function upsertParticipant(participant: RoomParticipant): void {
    const others = state.participants.filter((p) => p.personId !== participant.personId)
    state.participants = [...others, participant]
  }

  function handle(message: ServerMessage): void {
    switch (message.type) {
      case 'room.joined':
        state.joined = true
        state.self = message.self
        state.readOnly = message.readOnly
        state.participants = message.participants
        state.languageId = message.languageId
        state.endsAt = message.endsAt
        state.recordingStatus = message.recordingStatus
        editor?.setReadOnly(message.readOnly)
        editor?.setLanguage(languageName(message.languageId))
        cursors.clear()
        for (const cursor of message.cursors) cursors.set(cursor.personId, cursor.ranges)
        renderCursors()
        break
      case 'cursor.update':
        cursors.set(message.from, message.ranges)
        renderCursors()
        break
      case 'editor.language':
        state.languageId = message.languageId
        editor?.setLanguage(languageName(message.languageId))
        break
      case 'participant.joined':
        upsertParticipant({ personId: message.personId, name: message.name, role: message.role, online: message.online })
        break
      case 'participant.left': {
        cursors.delete(message.personId)
        const existing = state.participants.find((p) => p.personId === message.personId)
        if (existing) upsertParticipant({ ...existing, online: false })
        renderCursors()
        break
      }
      case 'recording.status':
        state.recordingStatus = message.status
        break
      case 'session.extended':
      case 'session.ending':
        state.endsAt = message.endsAt
        break
      case 'editor.closed':
        state.closedReason = message.reason
        editor?.setReadOnly(true)
        cursors.clear()
        renderCursors()
        break
    }
    options.onMessage?.(message, state)
  }

  function attach(parent: HTMLElement, url: string): void {
    dispose()
    editor = new CodeEditor({
      parent,
      dark: options.dark.value,
      readOnly: true,
      onLocalChange: (operation) => {
        client?.applyLocal(operation)
        renderCursors()
      },
      onSelectionChange: (ranges) => {
        if (cursorTimer) clearTimeout(cursorTimer)
        cursorTimer = setTimeout(() => client?.sendCursor(ranges), 80)
      },
    })

    client = new EditorClient(url, editor, {
      onMessage: handle,
      onConnectionChange: (connected) => {
        state.connected = connected
      },
      onClosed: (code) => {
        state.closeCode = code
        state.participants = state.participants.map((p) => ({ ...p, online: false }))
        editor?.setReadOnly(true)
        cursors.clear()
        renderCursors()
      },
    })
    client.connect()
  }

  function changeLanguage(languageId: string): void {
    client?.changeLanguage(languageId)
  }

  watch(options.dark, (dark) => editor?.setDark(dark))
  watch(options.languages, () => editor?.setLanguage(languageName(state.languageId)))

  function dispose(): void {
    if (cursorTimer) {
      clearTimeout(cursorTimer)
      cursorTimer = null
    }
    client?.disconnect()
    editor?.destroy()
    client = null
    editor = null
    cursors.clear()
    Object.assign(state, initialState())
  }

  onBeforeUnmount(dispose)

  return { state, attach, changeLanguage, dispose }
}
