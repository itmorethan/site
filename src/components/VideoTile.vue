<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import type { MediaTile } from '@/livecoding/useMediaRoom'

const props = defineProps<{ tile: MediaTile }>()
const video = ref<HTMLVideoElement | null>(null)
const audio = ref<HTMLAudioElement | null>(null)

watch(
  [() => props.tile.video, video],
  ([track, element], [oldTrack]) => {
    if (oldTrack && oldTrack !== track) oldTrack.detach()
    if (track && element) track.attach(element)
  },
  { immediate: true },
)

watch(
  [() => props.tile.audio, audio],
  ([track, element], [oldTrack]) => {
    if (oldTrack && oldTrack !== track) oldTrack.detach()
    if (track && element) track.attach(element)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  props.tile.video?.detach()
  props.tile.audio?.detach()
})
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
  border-radius: var(--radius-m);
  overflow: hidden;
  border: 2px solid transparent;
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
  color: var(--color-text-muted);
}

.caption {
  position: absolute;
  left: var(--space-s);
  bottom: var(--space-s);
  padding: 0 var(--space-xs);
  border-radius: var(--radius-s);
  background: var(--color-overlay);
  color: var(--color-on-overlay);
  font-size: var(--font-size-s);
}
</style>
