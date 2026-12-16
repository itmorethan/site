import { cpp } from '@codemirror/lang-cpp'
import { java } from '@codemirror/lang-java'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { StreamLanguage } from '@codemirror/language'
import { kotlin } from '@codemirror/legacy-modes/mode/clike'
import { go } from '@codemirror/legacy-modes/mode/go'
import { Annotation, type ChangeSet, Compartment, EditorState, type Extension, StateEffect, StateField } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { Decoration, type DecorationSet, EditorView, WidgetType } from '@codemirror/view'
import { basicSetup } from 'codemirror'
import { TextOperation } from './ot/TextOperation'
import type { SelectionRange } from './protocol'

export interface RemoteCursor {
  personId: string
  name: string
  color: string
  ranges: SelectionRange[]
}

const remote = Annotation.define<boolean>()
const setCursors = StateEffect.define<RemoteCursor[]>()

class CaretWidget extends WidgetType {
  constructor(
    private readonly name: string,
    private readonly color: string,
  ) {
    super()
  }

  eq(other: CaretWidget): boolean {
    return other.name === this.name && other.color === this.color
  }

  toDOM(): HTMLElement {
    const caret = document.createElement('span')
    caret.className = 'cm-remote-caret'
    caret.style.borderColor = this.color
    const label = document.createElement('span')
    label.className = 'cm-remote-label'
    label.style.background = this.color
    label.textContent = this.name
    caret.appendChild(label)
    return caret
  }
}

const cursorField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, tr) {
    let result = decorations.map(tr.changes)
    for (const effect of tr.effects) {
      if (!effect.is(setCursors)) continue
      const length = tr.state.doc.length
      const clamp = (n: number) => Math.max(0, Math.min(n, length))
      const ranges = effect.value.flatMap((cursor) =>
        cursor.ranges.flatMap((range) => {
          const from = clamp(Math.min(range.anchor, range.head))
          const to = clamp(Math.max(range.anchor, range.head))
          const caret = Decoration.widget({ widget: new CaretWidget(cursor.name, cursor.color), side: 1 }).range(
            clamp(range.head),
          )
          if (from === to) return [caret]
          const mark = Decoration.mark({
            attributes: { style: `background: color-mix(in srgb, ${cursor.color} 25%, transparent)` },
          }).range(from, to)
          return [mark, caret]
        }),
      )
      result = Decoration.set(ranges, true)
    }
    return result
  },
  provide: (field) => EditorView.decorations.from(field),
})

const cursorTheme = EditorView.baseTheme({
  '.cm-remote-caret': {
    position: 'relative',
    borderLeft: '2px solid',
    marginLeft: '-1px',
    marginRight: '-1px',
  },
  '.cm-remote-label': {
    position: 'absolute',
    top: '-1.4em',
    left: '-2px',
    padding: '0 4px',
    fontSize: '11px',
    color: '#fff',
    whiteSpace: 'nowrap',
    borderRadius: '3px',
    pointerEvents: 'none',
  },
})

export function languageExtension(name: string | undefined): Extension {
  switch (name?.toLowerCase()) {
    case 'kotlin':
      return StreamLanguage.define(kotlin)
    case 'java':
      return java()
    case 'python':
      return python()
    case 'c++':
    case 'cpp':
    case 'c':
      return cpp()
    case 'javascript':
    case 'typescript':
      return javascript({ typescript: name?.toLowerCase() === 'typescript' })
    case 'go':
      return StreamLanguage.define(go)
    default:
      return []
  }
}

/** Converts the changes of a CodeMirror transaction to an operation on the document before it. */
export function toOperation(changes: ChangeSet, baseLength: number): TextOperation {
  const operation = new TextOperation()
  let position = 0
  changes.iterChanges((fromA, toA, _fromB, _toB, inserted) => {
    operation.retain(fromA - position)
    operation.delete(toA - fromA)
    operation.insert(inserted.toString())
    position = toA
  })
  operation.retain(baseLength - position)
  return operation
}

/** Converts an operation to CodeMirror changes in the coordinates of the current document. */
export function toChanges(operation: TextOperation): { from: number; to?: number; insert?: string }[] {
  const changes: { from: number; to?: number; insert?: string }[] = []
  let index = 0
  for (const op of operation.ops) {
    if (typeof op === 'string') {
      changes.push({ from: index, insert: op })
    } else if (op > 0) {
      index += op
    } else {
      changes.push({ from: index, to: index - op })
      index -= op
    }
  }
  return changes
}

export interface CodeEditorOptions {
  parent: HTMLElement
  dark: boolean
  readOnly: boolean
  onLocalChange(operation: TextOperation): void
  onSelectionChange(ranges: SelectionRange[]): void
}

export class CodeEditor {
  private readonly view: EditorView
  private readonly language = new Compartment()
  private readonly theme = new Compartment()
  private readonly editable = new Compartment()

  constructor(options: CodeEditorOptions) {
    this.view = new EditorView({
      parent: options.parent,
      state: EditorState.create({
        doc: '',
        extensions: [
          basicSetup,
          cursorField,
          cursorTheme,
          this.language.of([]),
          this.theme.of(options.dark ? oneDark : []),
          this.editable.of(this.editableExtension(options.readOnly)),
          EditorView.updateListener.of((update) => {
            for (const tr of update.transactions) {
              if (tr.docChanged && !tr.annotation(remote)) {
                options.onLocalChange(toOperation(tr.changes, tr.startState.doc.length))
              }
            }
            if (update.selectionSet && update.transactions.some((tr) => !tr.annotation(remote))) {
              options.onSelectionChange(
                update.state.selection.ranges.map((range) => ({ anchor: range.anchor, head: range.head })),
              )
            }
          }),
        ],
      }),
    })
  }

  getText(): string {
    return this.view.state.doc.toString()
  }

  getSelection(): SelectionRange[] {
    return this.view.state.selection.ranges.map((range) => ({ anchor: range.anchor, head: range.head }))
  }

  setText(text: string): void {
    this.view.dispatch({
      changes: { from: 0, to: this.view.state.doc.length, insert: text },
      annotations: remote.of(true),
    })
  }

  applyRemote(operation: TextOperation): void {
    this.view.dispatch({ changes: toChanges(operation), annotations: remote.of(true) })
  }

  setCursors(cursors: RemoteCursor[]): void {
    this.view.dispatch({ effects: setCursors.of(cursors), annotations: remote.of(true) })
  }

  setLanguage(name: string | undefined): void {
    this.view.dispatch({ effects: this.language.reconfigure(languageExtension(name)) })
  }

  setDark(dark: boolean): void {
    this.view.dispatch({ effects: this.theme.reconfigure(dark ? oneDark : []) })
  }

  setReadOnly(readOnly: boolean): void {
    this.view.dispatch({ effects: this.editable.reconfigure(this.editableExtension(readOnly)) })
  }

  destroy(): void {
    this.view.destroy()
  }

  private editableExtension(readOnly: boolean): Extension {
    return [EditorState.readOnly.of(readOnly), EditorView.editable.of(!readOnly)]
  }
}
