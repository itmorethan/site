<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import VideoTile from '@/features/interviews/components/VideoTile.vue'
import { useLiveEditor } from '@/features/interviews/livecoding/useLiveEditor'
import { useMediaRoom } from '@/features/interviews/livecoding/useMediaRoom'

// The page opened by LiveKit Egress to record the interview: the videos and the editor in read-only mode.
// Egress passes `url` and `token` of the media room; the live-coding service adds the path parameters.
const { interviewId, recorderToken } = defineProps<{ interviewId: string; recorderToken: string }>()

const route = useRoute()
const { tiles, connected: mediaConnected, connect: connectMedia } = useMediaRoom()
const editorHost = useTemplateRef<HTMLElement>('editorHost')
const editor = useLiveEditor({
  dark: ref(true),
  languages: ref([]),
})

const ready = computed(() => mediaConnected.value && editor.state.joined)
let started = false
watch(ready, (value) => {
  if (value && !started) {
    started = true
    // Egress starts recording after this message in the console.
    // eslint-disable-next-line no-console -- console output is the recorder's control channel
    console.log('START_RECORDING')
  }
})

watch(
  () => editor.state.closedReason,
  (reason) => {
    // eslint-disable-next-line no-console -- console output is the recorder's control channel
    if (reason) console.log('END_RECORDING')
  },
)

onMounted(async () => {
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
  const wsUrl = `${scheme}://${location.host}/ws/interviews/${encodeURIComponent(interviewId)}?recorderToken=${encodeURIComponent(recorderToken)}`
  if (editorHost.value) {
    editor.attach(editorHost.value, wsUrl)
  }
  const url = route.query.url
  const token = route.query.token
  if (typeof url === 'string' && typeof token === 'string') {
    await connectMedia(url, token, false)
  }
})
</script>

<template>
  <div class="recorder">
    <div ref="editorHost" class="editor" />
    <div class="videos">
      <VideoTile v-for="tile in tiles" :key="tile.identity" :tile="tile" />
    </div>
  </div>
</template>

<style scoped>
.recorder {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: var(--space-s);
  height: 100vh;
  padding: var(--space-s);
  background: var(--color-video);
}

.editor {
  overflow: hidden;
  border-radius: var(--radius-m);
}

/* noinspection CssUnusedSymbol */
.editor :deep(.cm-editor) {
  height: 100%;
  font-size: 15px;
}

/* noinspection CssUnusedSymbol */
.editor :deep(.cm-scroller) {
  font-family: var(--font-mono), monospace;
}

.videos {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}
</style>
