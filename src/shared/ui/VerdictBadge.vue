<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'
import type { SubmissionVerdict } from '@/shared/api/types'

/** Verdict of a tested solution: short code in JetBrains Mono + icon, full name in the tooltip/aria-label. */
const { verdict } = defineProps<{ verdict: SubmissionVerdict }>()

const META: Record<SubmissionVerdict, { code: string; name: string; tone: string; icon: IconName }> = {
  OK: { code: 'OK', name: 'Принято', tone: 'success', icon: 'check' },
  WRONG_ANSWER: { code: 'WA', name: 'Неверный ответ', tone: 'danger', icon: 'x' },
  TIME_LIMIT: { code: 'TL', name: 'Превышено время', tone: 'warning', icon: 'clock' },
  MEMORY_LIMIT: { code: 'ML', name: 'Превышена память', tone: 'warning', icon: 'alert' },
  RUNTIME_ERROR: { code: 'RE', name: 'Ошибка выполнения', tone: 'danger', icon: 'alert' },
  COMPILATION_ERROR: { code: 'CE', name: 'Ошибка компиляции', tone: 'neutral', icon: 'code' },
}

const meta = computed(() => META[verdict])
</script>

<template>
  <span class="ui-verdict" :data-tone="meta.tone" :title="meta.name" :aria-label="meta.name">
    <AppIcon :name="meta.icon" :size="16" />{{ meta.code }}
  </span>
</template>

<style scoped>
.ui-verdict {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  height: 22px;
  padding: 0 var(--space-s);
  border-radius: var(--radius-xs);
  font: var(--font-weight-bold) var(--font-size-xs) / var(--line-height-xs) var(--font-mono);
  white-space: nowrap;
}

.ui-verdict :deep(svg) {
  width: 14px;
  height: 14px;
  stroke-width: 2;
}

.ui-verdict[data-tone='success'] {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.ui-verdict[data-tone='danger'] {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.ui-verdict[data-tone='warning'] {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.ui-verdict[data-tone='neutral'] {
  background: var(--color-surface-hover);
  color: var(--color-text-secondary);
}
</style>
