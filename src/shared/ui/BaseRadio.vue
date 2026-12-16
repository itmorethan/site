<script setup lang="ts" generic="T extends string">
/** Radio button. Group several with the same v-model; wrap them in role="radiogroup" with a label. */
const model = defineModel<T>({ required: true })

const { value, label, name, disabled = false } = defineProps<{
  value: T
  label: string
  name: string
  disabled?: boolean
}>()
</script>

<template>
  <label class="ui-radio" :data-disabled="disabled || undefined">
    <input v-model="model" class="ui-radio__dot" type="radio" :name="name" :value="value" :disabled="disabled" />
    <span>{{ label }}</span>
  </label>
</template>

<style scoped>
.ui-radio {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.ui-radio[data-disabled] {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}

.ui-radio__dot {
  appearance: none;
  flex: none;
  width: 18px;
  height: 18px;
  margin: 0;
  border: 1.5px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-surface);
  cursor: inherit;
  transition: border var(--duration-fast) var(--ease-out);
}

.ui-radio__dot:hover:not(:disabled) {
  border-color: var(--color-primary);
}

.ui-radio__dot:checked {
  border: 5px solid var(--color-primary);
}
</style>
