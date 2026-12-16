<script setup lang="ts" generic="T extends string">
/** Exclusive choice of 2–5 short options (format, priority, period). For more options use BaseSelect. */
const model = defineModel<T>({ required: true })

const {
  options,
  label,
  fill = false,
  size = 'md',
} = defineProps<{
  options: { value: T; label: string; disabled?: boolean }[]
  /** Accessible group name (visible label is rendered by the parent). */
  label: string
  /** Stretch to the container width with equal segments. */
  fill?: boolean
  size?: 'sm' | 'md'
}>()
</script>

<template>
  <div class="ui-segmented" role="radiogroup" :aria-label="label" :data-fill="fill || undefined" :data-size="size">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      class="ui-segmented__item"
      :aria-checked="model === option.value"
      :disabled="option.disabled"
      @click="model = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.ui-segmented {
  display: inline-flex;
  gap: var(--space-xs);
  padding: var(--space-xs);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-m);
  background: var(--color-surface-subtle);
}

.ui-segmented[data-fill] {
  display: flex;
}

.ui-segmented[data-fill] .ui-segmented__item {
  flex: 1;
}

.ui-segmented__item {
  height: 28px;
  padding: 0 var(--space-sm);
  border: 0;
  border-radius: var(--radius-xs);
  background: none;
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.ui-segmented[data-size='sm'] .ui-segmented__item {
  height: 22px;
  padding: 0 var(--space-s);
  font-size: var(--font-size-xs);
}

.ui-segmented__item:hover:not(:disabled) {
  color: var(--color-text);
}

.ui-segmented__item[aria-checked='true'] {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.ui-segmented__item:disabled {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}
</style>
