import { TextOperation, type WireOperation } from './ot/TextOperation'
import type { ServerMessage, SelectionRange } from './protocol'

/** The document shown to the user, for example a CodeMirror view. */
export interface EditorDocument {
  getText(): string
  setText(text: string): void
  applyRemote(operation: TextOperation): void
  /** The current selection of the user, in the coordinates of the local document. */
  getSelection(): SelectionRange[]
}

export interface EditorClientHandlers {
  /** Every message of the server except the synchronization of the code. */
  onMessage(message: ServerMessage): void
  /** The connection is closed for good: the room is closed, the person is removed or replaced. */
  onClosed(code: number): void
  onConnectionChange(connected: boolean): void
}

interface PendingOperation {
  opId: string
  operation: TextOperation
}

const PING_INTERVAL_MS = 25_000
const FINAL_CLOSE_CODES = new Set([1000, 4000, 4001, 4003])

/**
 * Client of the shared editor: Operational Transformation with a central server, as described in
 * doc/asyncapi/asyncapi.yaml. At most one operation waits for the confirmation, later changes are
 * composed into a buffer.
 */
export class EditorClient {
  revision = 0
  private outstanding: PendingOperation | null = null
  private buffer: TextOperation | null = null
  private hasDocument = false
  private socket: WebSocket | null = null
  private pingTimer: ReturnType<typeof setInterval> | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectDelay = 1000
  private stopped = false
  private cursorPending = false

  constructor(
    private readonly url: string,
    private readonly document: EditorDocument,
    private readonly handlers: EditorClientHandlers,
  ) {}

  get synchronized(): boolean {
    return this.outstanding === null && this.buffer === null
  }

  connect(): void {
    this.stopped = false
    const socket = new WebSocket(this.url)
    this.socket = socket

    socket.onopen = () => {
      this.reconnectDelay = 1000
      this.handlers.onConnectionChange(true)
      this.pingTimer = setInterval(() => this.send({ type: 'ping' }), PING_INTERVAL_MS)
    }
    socket.onmessage = (event) => this.receive(JSON.parse(event.data) as ServerMessage)
    socket.onclose = (event) => {
      this.clearPing()
      this.handlers.onConnectionChange(false)
      if (this.socket !== socket) return
      this.socket = null
      if (this.stopped || FINAL_CLOSE_CODES.has(event.code)) {
        this.stopped = true
        this.handlers.onClosed(event.code)
        return
      }
      this.reconnectTimer = setTimeout(() => this.connect(), this.reconnectDelay)
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30_000)
    }
  }

  disconnect(): void {
    this.stopped = true
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.clearPing()
    this.socket?.close(1000)
    this.socket = null
  }

  /** A change made by the user in the local document. */
  applyLocal(operation: TextOperation): void {
    if (operation.isNoop()) return
    if (this.outstanding === null) {
      this.outstanding = { opId: crypto.randomUUID(), operation }
      this.sendOutstanding()
    } else {
      this.buffer = this.buffer ? this.buffer.compose(operation) : operation
    }
  }

  /**
   * Positions of the local document match the revision of the server only without unconfirmed changes,
   * so otherwise the cursor is sent after the confirmation, with the selection of that moment.
   */
  sendCursor(ranges: SelectionRange[] = this.document.getSelection()): void {
    if (!this.synchronized) {
      this.cursorPending = true
      return
    }
    this.cursorPending = false
    if (ranges.length > 0) {
      this.send({ type: 'cursor.update', revision: this.revision, ranges: ranges.slice(0, 32) })
    }
  }

  changeLanguage(languageId: string): void {
    this.send({ type: 'editor.language', languageId })
  }

  /** Moves a position from the document of the server to the local document with the unconfirmed changes. */
  toLocalIndex(index: number): number {
    let result = index
    if (this.outstanding) result = this.outstanding.operation.transformIndex(result)
    if (this.buffer) result = this.buffer.transformIndex(result)
    return result
  }

  private receive(message: ServerMessage): void {
    switch (message.type) {
      case 'room.joined':
        if (!this.hasDocument || this.synchronized) {
          this.reset(message.revision, message.text)
        } else {
          this.send({ type: 'editor.resync', revision: this.revision })
        }
        break
      case 'editor.ack':
        if (this.outstanding?.opId === message.opId) this.acknowledge(message.revision)
        break
      case 'editor.op':
        this.receiveOperation(message.revision, message.opId, message.operation)
        break
      case 'editor.ops': {
        const pending = this.outstanding
        for (const op of message.ops) this.receiveOperation(op.revision, op.opId, op.operation)
        // The unconfirmed operation did not reach the server before the connection was lost.
        if (pending && this.outstanding === pending) this.sendOutstanding()
        break
      }
      case 'editor.reset':
        this.outstanding = null
        this.buffer = null
        this.reset(message.revision, message.text)
        break
      case 'pong':
        return
    }
    this.handlers.onMessage(message)
  }

  private receiveOperation(revision: number, opId: string, wire: WireOperation): void {
    if (revision <= this.revision) return
    if (revision !== this.revision + 1) {
      this.send({ type: 'editor.resync', revision: this.revision })
      return
    }
    if (this.outstanding?.opId === opId) {
      this.acknowledge(revision)
      return
    }

    let operation = TextOperation.fromWire(wire)
    if (this.outstanding) {
      const [outstanding, transformed] = TextOperation.transform(this.outstanding.operation, operation)
      this.outstanding.operation = outstanding
      operation = transformed
    }
    if (this.buffer) {
      const [buffer, transformed] = TextOperation.transform(this.buffer, operation)
      this.buffer = buffer
      operation = transformed
    }
    this.revision = revision
    this.document.applyRemote(operation)
  }

  private acknowledge(revision: number): void {
    this.revision = revision
    this.outstanding = null
    if (this.buffer) {
      this.outstanding = { opId: crypto.randomUUID(), operation: this.buffer }
      this.buffer = null
      this.sendOutstanding()
    } else if (this.cursorPending) {
      this.sendCursor()
    }
  }

  private reset(revision: number, text: string): void {
    this.revision = revision
    this.hasDocument = true
    this.document.setText(text)
  }

  private sendOutstanding(): void {
    if (!this.outstanding) return
    this.send({
      type: 'editor.op',
      revision: this.revision,
      opId: this.outstanding.opId,
      operation: this.outstanding.operation.ops,
    })
  }

  private send(message: object): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message))
    }
  }

  private clearPing(): void {
    if (this.pingTimer) clearInterval(this.pingTimer)
    this.pingTimer = null
  }
}
