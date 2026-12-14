<script setup lang="ts">
import { Compartment, EditorState } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView } from '@codemirror/view'
import { basicSetup } from 'codemirror'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { languageExtension } from '@/features/interviews/livecoding/codemirror'

const model = defineModel<string>({ default: '' })

const {
  language = undefined,
  dark = false,
  readonly = false,
} = defineProps<{
  language?: string
  dark?: boolean
  readonly?: boolean
}>()

const host = useTemplateRef<HTMLElement>('host')
const languageComp = new Compartment()
const themeComp = new Compartment()
const readonlyComp = new Compartment()

let view: EditorView | null = null
let syncingFromModel = false

onMounted(() => {
  if (!host.value) return
  view = new EditorView({
    parent: host.value,
    state: EditorState.create({
      doc: model.value,
      extensions: [
        basicSetup,
        languageComp.of(languageExtension(language)),
        themeComp.of(dark ? oneDark : []),
        readonlyComp.of([EditorState.readOnly.of(readonly), EditorView.editable.of(!readonly)]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !syncingFromModel) {
            model.value = update.state.doc.toString()
          }
        }),
      ],
    }),
  })
})

watch(model, (next) => {
  if (!view || view.state.doc.toString() === next) return
  syncingFromModel = true
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } })
  syncingFromModel = false
})

watch(
  () => language,
  (next) => {
    view?.dispatch({ effects: languageComp.reconfigure(languageExtension(next)) })
  },
)

watch(
  () => dark,
  (next) => {
    view?.dispatch({ effects: themeComp.reconfigure(next ? oneDark : []) })
  },
)

watch(
  () => readonly,
  (next) => {
    view?.dispatch({
      effects: readonlyComp.reconfigure([EditorState.readOnly.of(next), EditorView.editable.of(!next)]),
    })
  },
)

onBeforeUnmount(() => {
  view?.destroy()
  view = null
})
</script>

<template>
  <div ref="host" class="code-editor-field" />
</template>

<style scoped>
.code-editor-field {
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-m);
  overflow: hidden;
  min-height: 320px;
  height: 46vh;
  background: var(--color-surface);
}

/* noinspection CssUnusedSymbol */
.code-editor-field :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}

/* noinspection CssUnusedSymbol */
.code-editor-field :deep(.cm-scroller) {
  font-family: var(--font-mono), monospace;
}
</style>
