<script setup lang="ts">
const model = defineModel<string | number>({ default: '' })

const {
  label = undefined,
  type = 'text',
  placeholder = undefined,
  error = null,
  hint = undefined,
  disabled = false,
  required = false,
  autocomplete = undefined,
  min = undefined,
  max = undefined,
  step = undefined,
  mono = false,
} = defineProps<{
  label?: string
  type?: string
  placeholder?: string
  error?: string | null
  hint?: string
  disabled?: boolean
  required?: boolean
  autocomplete?: string
  min?: number | string
  max?: number | string
  step?: number | string
  mono?: boolean
}>()
</script>

<template>
  <label class="ui-field">
    <span v-if="label" class="ui-field__label">
      {{ label }}
      <span v-if="required" class="ui-field__req" aria-hidden="true">*</span>
    </span>
    <input
      v-model="model"
      class="ui-input"
      :class="{ 'ui-input--invalid': Boolean(error), mono }"
      :type="type"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :autocomplete="autocomplete"
      :min="min"
      :max="max"
      :step="step"
    />
    <span v-if="error" class="ui-field__error">{{ error }}</span>
    <span v-else-if="hint" class="ui-field__hint">{{ hint }}</span>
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

.ui-input {
  width: 100%;
  font: inherit;
  min-height: 40px;
  padding: 0 14px;
  border-radius: var(--radius-m);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.ui-input::placeholder {
  color: var(--color-text-muted);
}

.ui-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.ui-input:disabled {
  background: var(--color-surface-subtle);
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.ui-input--invalid {
  border-color: var(--color-danger);
}

.ui-input--invalid:focus {
  border-color: var(--color-danger);
  box-shadow: 0 0 0 3px var(--color-danger-soft);
}

.ui-field__error {
  font-size: var(--font-size-s);
  color: var(--color-danger);
}

.ui-field__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
</style>
