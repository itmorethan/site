<script setup lang="ts">
const model = defineModel<string>({ default: '' })

const {
  label = undefined,
  placeholder = undefined,
  error = null,
  hint = undefined,
  rows = 4,
  disabled = false,
  required = false,
  mono = false,
} = defineProps<{
  label?: string
  placeholder?: string
  error?: string | null
  hint?: string
  rows?: number
  disabled?: boolean
  required?: boolean
  mono?: boolean
}>()
</script>

<template>
  <label class="ui-field">
    <span v-if="label" class="ui-field__label">
      {{ label }}
      <span v-if="required" class="ui-field__req" aria-hidden="true">*</span>
    </span>
    <textarea
      v-model="model"
      class="ui-textarea"
      :class="{ 'ui-textarea--invalid': Boolean(error), mono }"
      :placeholder="placeholder"
      :rows="rows"
      :disabled="disabled"
      :required="required"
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

.ui-textarea {
  width: 100%;
  font: inherit;
  padding: 10px 14px;
  border-radius: var(--radius-m);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
  resize: vertical;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.ui-textarea::placeholder {
  color: var(--color-text-muted);
}

.ui-textarea:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.ui-textarea:disabled {
  background: var(--color-surface-subtle);
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.ui-textarea--invalid {
  border-color: var(--color-danger);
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
