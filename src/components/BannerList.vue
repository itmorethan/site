<script setup lang="ts">
import type { Banner } from '@/composables/useBanners'

defineProps<{ banners: Banner[] }>()
const emit = defineEmits<{ dismiss: [id: number] }>()

const icons: Record<Banner['kind'], string> = { info: 'ℹ', warning: '⚠', danger: '⛔', success: '✔' }
</script>

<template>
  <div v-if="banners.length" class="banners">
    <div v-for="banner in banners" :key="banner.id" class="banner" :class="banner.kind">
      <span>{{ icons[banner.kind] }}</span>
      <span class="text">{{ banner.text }}</span>
      <button v-if="banner.action" class="btn" type="button" @click="banner.action.run">{{ banner.action.label }}</button>
      <button class="btn" type="button" title="Скрыть" @click="emit('dismiss', banner.id)">✕</button>
    </div>
  </div>
</template>

<style scoped>
.banners {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  margin-bottom: var(--space-s);
}

.banner {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  padding: var(--space-xs) var(--space-s);
  border: 1px solid currentColor;
  border-radius: var(--radius-s);
  background: var(--color-surface);
}

.text {
  flex: 1;
  color: var(--color-text);
}

.info {
  color: var(--color-primary);
}

.warning {
  color: var(--color-warning);
}

.danger {
  color: var(--color-danger);
}

.success {
  color: var(--color-success);
}
</style>
