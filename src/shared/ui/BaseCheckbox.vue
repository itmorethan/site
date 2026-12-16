<script setup lang="ts">
/** Checkbox with a label; `count` renders a muted number on the right (filter facets). */
const model = defineModel<boolean>({ default: false })

const { label, count = undefined, disabled = false } = defineProps<{
  label: string
  count?: number
  disabled?: boolean
}>()
</script>

<template>
  <label class="ui-check" :data-disabled="disabled || undefined">
    <input v-model="model" class="ui-check__box" type="checkbox" :disabled="disabled" />
    <span>{{ label }}</span>
    <span v-if="count !== undefined" class="ui-check__count">{{ count }}</span>
  </label>
</template>

<style scoped>
.ui-check {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.ui-check[data-disabled] {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}

.ui-check__box {
  appearance: none;
  display: grid;
  place-items: center;
  flex: none;
  width: 18px;
  height: 18px;
  margin: 0;
  border: 1.5px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  cursor: inherit;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.ui-check__box:hover:not(:disabled) {
  border-color: var(--color-primary);
}

.ui-check__box:checked {
  border-color: var(--color-primary);
  background: var(--color-primary);
}

.ui-check__box:checked::after {
  content: '';
  width: 9px;
  height: 5px;
  border: 2px solid var(--color-on-primary);
  border-top: 0;
  border-right: 0;
  transform: rotate(-45deg) translate(1px, -1px);
}

.ui-check__box:disabled {
  background: var(--color-surface-subtle);
  border-color: var(--color-border);
}

.ui-check__count {
  margin-left: auto;
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
