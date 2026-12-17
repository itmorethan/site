<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

/**
 * Empty, loading-free «nothing here» and error states. One outline icon, a title,
 * one line of explanation and at most one or two actions. No illustrations.
 */
const {
  title,
  description = undefined,
  tone = 'neutral',
  icon = undefined,
  bare = false,
} = defineProps<{
  title: string
  description?: string
  tone?: 'neutral' | 'danger'
  icon?: IconName
  /** Render without its own block border (when placed inside an existing block). */
  bare?: boolean
}>()

const resolvedIcon = computed<IconName>(() => icon ?? (tone === 'danger' ? 'alertCircle' : 'search'))
</script>

<template>
  <div class="ui-empty" :data-tone="tone" :data-bare="bare || undefined" :role="tone === 'danger' ? 'alert' : undefined">
    <AppIcon class="ui-empty__icon" :name="resolvedIcon" :size="40" />
    <h3 class="ui-empty__title">{{ title }}</h3>
    <p v-if="description" class="ui-empty__description">{{ description }}</p>
    <div v-if="$slots.actions" class="ui-empty__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.ui-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: var(--space-2xl) var(--space-l);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-m);
  color: var(--color-text-secondary);
}

.ui-empty[data-bare] {
  border: 0;
  background: transparent;
}

.ui-empty__icon {
  margin-bottom: var(--space-sm);
  color: var(--color-text-muted);
  stroke-width: 1.25;
}

.ui-empty[data-tone='danger'] .ui-empty__icon {
  color: var(--color-danger);
}

.ui-empty__title {
  margin: 0 0 var(--space-xs);
  font: var(--font-weight-semibold) var(--font-size-l) / var(--line-height-l) var(--font-display);
  color: var(--color-text);
}

.ui-empty__description {
  max-width: 520px;
}

.ui-empty__actions {
  margin-top: var(--space-m);
  display: flex;
  justify-content: center;
  gap: var(--space-s);
  flex-wrap: wrap;
}
</style>
