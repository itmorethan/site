<script setup lang="ts">
export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent'

const {
  tone = 'neutral',
  label = undefined,
  dot = false,
} = defineProps<{
  tone?: BadgeTone
  label?: string
  dot?: boolean
}>()
</script>

<template>
  <span class="ui-badge" :data-tone="tone">
    <span v-if="dot" class="ui-badge__dot" aria-hidden="true" />
    <slot>{{ label }}</slot>
  </span>
</template>

<style scoped>
.ui-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  font-size: var(--font-size-xs);
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}

.ui-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.ui-badge[data-tone='neutral'] {
  background: var(--color-surface-subtle);
  color: var(--color-text-secondary);
}

.ui-badge[data-tone='info'] {
  background: var(--color-primary-soft);
  color: var(--color-primary);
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

.ui-badge[data-tone='accent'] {
  background: var(--color-accent-soft);
  color: var(--color-accent);
}
</style>
