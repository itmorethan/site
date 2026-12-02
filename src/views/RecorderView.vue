<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import VideoTile from '@/components/VideoTile.vue'
import { useLiveEditor } from '@/livecoding/useLiveEditor'
import { useMediaRoom } from '@/livecoding/useMediaRoom'

// The page opened by LiveKit Egress to record the interview: the videos and the editor in read-only mode.
// Egress passes `url` and `token` of the media room; the live-coding service adds the path parameters.
const props = defineProps<{ interviewId: string; recorderToken: string }>()

const route = useRoute()
const media = useMediaRoom()
const editorHost = ref<HTMLElement | null>(null)
const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
const editor = useLiveEditor({
  url: `${scheme}://${location.host}/ws/interviews/${encodeURIComponent(props.interviewId)}?recorderToken=${encodeURIComponent(props.recorderToken)}`,
  dark: ref(true),
  languages: ref([]),
})

const ready = computed(() => media.connected.value && editor.state.joined)
let started = false
watch(ready, (value) => {
  if (value && !started) {
    started = true
    // Egress starts recording after this message in the console.
    console.log('START_RECORDING')
  }
})

watch(
  () => editor.state.closedReason,
  (reason) => {
    if (reason) console.log('END_RECORDING')
  },
)

onMounted(async () => {
  editor.attach(editorHost.value!)
  const url = route.query.url
  const token = route.query.token
  if (typeof url === 'string' && typeof token === 'string') {
    await media.connect(url, token, false)
  }
})
</script>

<template>
  <div class="recorder">
    <div ref="editorHost" class="editor" />
    <div class="videos">
      <VideoTile v-for="tile in media.tiles.value" :key="tile.identity" :tile="tile" />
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

.editor :deep(.cm-editor) {
  height: 100%;
  font-size: 15px;
}

.editor :deep(.cm-scroller) {
  font-family: var(--font-mono);
}

.videos {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}
</style>
