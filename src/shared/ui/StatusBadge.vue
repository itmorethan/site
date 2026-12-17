<script setup lang="ts">
import { computed } from 'vue'

/**
 * Status of a record (application stage, vacancy status, submission state).
 * Tone carries meaning: info = in progress (blue), process = service marks such as «вторая проверка» (violet),
 * success, warning (waiting / attention), danger (rejection, failure), neutral (new, archived).
 * The dot plus the label keep the status readable without color.
 */
export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'process' | 'accent'

const {
  tone = 'neutral',
  label = undefined,
  dot = true,
  outline = false,
} = defineProps<{
  tone?: BadgeTone
  label?: string
  dot?: boolean
  /** Non-clickable outlined label (grade, format). */
  outline?: boolean
}>()

/** `accent` is the legacy name of `process`. */
const resolvedTone = computed(() => (tone === 'accent' ? 'process' : tone))
</script>

<template>
  <span class="ui-badge" :data-tone="resolvedTone" :data-outline="outline || undefined">
    <span v-if="dot && !outline" class="ui-badge__dot" aria-hidden="true" />
    <slot>{{ label }}</slot>
  </span>
</template>

<style scoped>
.ui-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 var(--space-s);
  border-radius: var(--radius-xs);
  font: var(--font-weight-semibold) var(--font-size-xs) / var(--line-height-xs) var(--font-sans);
  white-space: nowrap;
}

.ui-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.ui-badge[data-tone='neutral'] {
  background: var(--color-surface-hover);
  color: var(--color-text-secondary);
}

.ui-badge[data-tone='info'] {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.ui-badge[data-tone='success'] {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.ui-badge[data-tone='warning'] {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.ui-badge[data-tone='danger'] {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.ui-badge[data-tone='process'] {
  background: var(--color-process-soft);
  color: var(--color-process);
}

.ui-badge[data-outline] {
  background: transparent;
  border: 1px solid var(--color-border-strong);
  color: var(--color-text-secondary);
}
</style>
