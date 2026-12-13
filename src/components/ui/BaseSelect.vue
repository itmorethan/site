<script setup lang="ts">
export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

const model = defineModel<string>({ default: '' })

const {
  label = undefined,
  options = undefined,
  placeholder = undefined,
  error = null,
  disabled = false,
  required = false,
} = defineProps<{
  label?: string
  options?: SelectOption[]
  placeholder?: string
  error?: string | null
  disabled?: boolean
  required?: boolean
}>()
</script>

<template>
  <label class="ui-field">
    <span v-if="label" class="ui-field__label">
      {{ label }}
      <span v-if="required" class="ui-field__req" aria-hidden="true">*</span>
    </span>
    <select
      v-model="model"
      class="ui-select"
      :class="{ 'ui-select--invalid': Boolean(error) }"
      :disabled="disabled"
      :required="required"
    >
      <option v-if="placeholder !== undefined" value="">{{ placeholder }}</option>
      <template v-if="options">
        <option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">
          {{ option.label }}
        </option>
      </template>
      <slot v-else />
    </select>
    <span v-if="error" class="ui-field__error">{{ error }}</span>
  </label>
</template>

<style scoped>
.ui-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.ui-field__label {
  font-size: var(--font-size-s);
  font-weight: 500;
  color: var(--color-text);
}

.ui-field__req {
  color: var(--color-danger);
}

.ui-select {
  width: 100%;
  font: inherit;
  min-height: 40px;
  padding: 0 12px;
  border-radius: var(--radius-m);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.ui-select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.ui-select:disabled {
  background: var(--color-surface-subtle);
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.ui-select--invalid {
  border-color: var(--color-danger);
}

.ui-field__error {
  font-size: var(--font-size-s);
  color: var(--color-danger);
}
</style>
