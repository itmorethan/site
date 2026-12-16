<script setup lang="ts">
import { useId } from 'vue'
import AppIcon from './AppIcon.vue'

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
  maxlength = undefined,
} = defineProps<{
  label?: string
  placeholder?: string
  error?: string | null
  hint?: string
  rows?: number
  disabled?: boolean
  required?: boolean
  mono?: boolean
  /** Shows a «12 / 500» counter under the field. */
  maxlength?: number
}>()

const id = useId()
</script>

<template>
  <div class="ui-field">
    <label v-if="label" class="ui-field__label" :for="id">
      {{ label }}<span v-if="required" class="ui-field__req" aria-hidden="true">*</span>
    </label>
    <textarea
      :id="id"
      v-model="model"
      class="ui-control"
      :class="{ 'ui-control--invalid': Boolean(error), mono }"
      :placeholder="placeholder"
      :rows="rows"
      :disabled="disabled"
      :required="required"
      :maxlength="maxlength"
      :aria-invalid="Boolean(error) || undefined"
    />
    <div v-if="error || hint || maxlength" class="ui-textarea__below">
      <span v-if="error" class="ui-field__error"><AppIcon name="alertCircle" :size="16" />{{ error }}</span>
      <span v-else-if="hint" class="ui-field__hint">{{ hint }}</span>
      <span v-if="maxlength" class="ui-field__hint ui-textarea__count">{{ model.length }} / {{ maxlength }}</span>
    </div>
  </div>
</template>

<style scoped>
.ui-textarea__below {
  display: flex;
  gap: var(--space-s);
  justify-content: space-between;
}

.ui-textarea__count {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
</style>
