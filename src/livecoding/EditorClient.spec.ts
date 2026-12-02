import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EditorClient } from './EditorClient'
import { TextOperation } from './ot/TextOperation'

class FakeSocket {
  static OPEN = 1
  static last: FakeSocket
  readyState = FakeSocket.OPEN
  sent: any[] = []
  onopen?: () => void
  onmessage?: (event: { data: string }) => void
  onclose?: (event: { code: number }) => void

  constructor() {
    FakeSocket.last = this
  }

  send(data: string) {
    this.sent.push(JSON.parse(data))
  }

  close() {}

  receive(message: object) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}

function setup() {
  const doc = {
    text: '',
    selection: [{ anchor: 0, head: 0 }],
    getText() {
      return this.text
    },
    setText(text: string) {
      this.text = text
    },
    applyRemote(op: TextOperation) {
      this.text = op.apply(this.text)
    },
    getSelection() {
      return this.selection
    },
  }
  const client = new EditorClient('ws://test', doc, { onMessage: () => {}, onClosed: () => {}, onConnectionChange: () => {} })
  client.connect()
  const socket = FakeSocket.last
  socket.onopen?.()
  socket.receive({ type: 'room.joined', revision: 3, text: 'abc', participants: [], cursors: [] })
  return { doc, client, socket }
}

describe('EditorClient', () => {
  beforeEach(() => vi.stubGlobal('WebSocket', FakeSocket))
  afterEach(() => vi.unstubAllGlobals())

  it('sends the cursor after the confirmation of the change', () => {
    const { doc, client, socket } = setup()
    const op = new TextOperation().retain(3).insert('d')
    doc.text = op.apply(doc.text)
    client.applyLocal(op)
    doc.selection = [{ anchor: 4, head: 4 }]
    client.sendCursor(doc.selection)
    expect(socket.sent.filter((m) => m.type === 'cursor.update')).toHaveLength(0)

    socket.receive({ type: 'editor.ack', opId: socket.sent[0].opId, revision: 4 })
    expect(socket.sent.at(-1)).toEqual({ type: 'cursor.update', revision: 4, ranges: [{ anchor: 4, head: 4 }] })
  })

  it('transforms a remote operation over the unconfirmed one', () => {
    const { doc, client, socket } = setup()
    const local = new TextOperation().insert('X').retain(3)
    doc.text = local.apply(doc.text)
    client.applyLocal(local)
    socket.receive({ type: 'editor.op', revision: 4, opId: 'other', operation: [3, 'Y'], authorId: 'b' })
    expect(doc.text).toBe('XabcY')
    socket.receive({ type: 'editor.ack', opId: socket.sent[0].opId, revision: 5 })
    expect(client.revision).toBe(5)
    expect(client.synchronized).toBe(true)
  })
})
