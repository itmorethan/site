<script setup lang="ts">
import AppIcon from './AppIcon.vue'

/** Tag for technologies and filters. Active = selected (blue). Removable shows a ×. */
const {
  label,
  active = false,
  removable = false,
  clickable = false,
} = defineProps<{
  label: string
  active?: boolean
  removable?: boolean
  clickable?: boolean
}>()

const emit = defineEmits<{
  click: []
  remove: []
}>()
</script>

<template>
  <button
    v-if="clickable"
    type="button"
    class="ui-tag ui-tag--clickable"
    :class="{ 'ui-tag--active': active }"
    :aria-pressed="active"
    @click="emit('click')"
  >
    {{ label }}
  </button>
  <span v-else class="ui-tag" :class="{ 'ui-tag--active': active }">
    {{ label }}
    <button
      v-if="removable"
      type="button"
      class="ui-tag__remove"
      :aria-label="`Убрать «${label}»`"
      @click="emit('remove')"
    >
      <AppIcon name="x" :size="16" />
    </button>
  </span>
</template>

<style scoped>
.ui-tag {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  height: 24px;
  padding: 0 var(--space-s);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font: var(--font-weight-semibold) var(--font-size-xs) / var(--line-height-xs) var(--font-sans);
  white-space: nowrap;
}

.ui-tag--clickable {
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.ui-tag--clickable:hover {
  border-color: var(--color-primary);
  color: var(--color-primary-text);
}

.ui-tag--active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.ui-tag__remove {
  display: grid;
  place-items: center;
  margin-right: -4px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-xs);
  background: none;
  color: inherit;
  cursor: pointer;
}

.ui-tag__remove:hover {
  background: var(--color-primary-muted);
}
</style>
