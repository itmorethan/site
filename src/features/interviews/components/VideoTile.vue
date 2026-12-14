<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import type { MediaTile } from '@/features/interviews/livecoding/useMediaRoom'

const { tile } = defineProps<{ tile: MediaTile }>()
const video = useTemplateRef<HTMLVideoElement>('video')
const audio = useTemplateRef<HTMLAudioElement>('audio')

watch(
  [() => tile.video, video],
  ([track, element], _, onCleanup) => {
    if (!track || !element) return
    track.attach(element)
    onCleanup(() => track.detach(element))
  },
  { immediate: true },
)

watch(
  [() => tile.audio, audio],
  ([track, element], _, onCleanup) => {
    if (!track || !element) return
    track.attach(element)
    onCleanup(() => track.detach(element))
  },
  { immediate: true },
)
</script>

<template>
  <div class="tile" :class="{ speaking: tile.speaking }">
    <video v-show="tile.video && tile.cameraEnabled" ref="video" autoplay playsinline :muted="tile.isLocal" />
    <div v-if="!tile.video || !tile.cameraEnabled" class="placeholder">{{ tile.name.slice(0, 1) }}</div>
    <audio v-if="!tile.isLocal" ref="audio" autoplay />
    <div class="caption">
      {{ tile.name }}<span v-if="tile.isLocal"> (вы)</span>
      <span v-if="!tile.microphoneEnabled"> · 🔇</span>
    </div>
  </div>
</template>

<style scoped>
.tile {
  position: relative;
  aspect-ratio: 4 / 3;
  background: var(--color-video);
  border-radius: var(--radius-l);
  overflow: hidden;
  border: 2px solid var(--color-border);
  transition: border-color 0.15s ease;
}

.tile.speaking {
  border-color: var(--color-success);
}

video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 40px;
  font-weight: 600;
  color: var(--color-text-muted);
}

.caption {
  position: absolute;
  left: var(--space-s);
  bottom: var(--space-s);
  padding: 2px var(--space-s);
  border-radius: var(--radius-s);
  background: var(--color-overlay);
  color: var(--color-on-overlay);
  font-size: var(--font-size-xs);
  font-weight: 500;
}
</style>
