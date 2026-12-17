<script setup lang="ts">
import { useId } from 'vue'
import BaseInput from './BaseInput.vue'

const from = defineModel<string | number>('from', { default: '' })
const to = defineModel<string | number>('to', { default: '' })

const {
  label,
  fromPlaceholder = 'от',
  toPlaceholder = 'до',
  fromError = null,
  toError = null,
  hint = undefined,
  min = 0,
  max = undefined,
  step = undefined,
} = defineProps<{
  label: string
  fromPlaceholder?: string
  toPlaceholder?: string
  fromError?: string | null
  toError?: string | null
  hint?: string
  min?: number
  max?: number
  step?: number
}>()

const hintId = useId()
</script>

<template>
  <fieldset class="ui-range" :aria-describedby="hint ? hintId : undefined">
    <legend class="ui-field__label">{{ label }}</legend>
    <div class="ui-range__fields">
      <BaseInput
        v-model="from"
        type="number"
        :aria-label="`${label}: от`"
        :placeholder="fromPlaceholder"
        :min="min"
        :max="max"
        :step="step"
        :error="fromError"
      />
      <BaseInput
        v-model="to"
        type="number"
        :aria-label="`${label}: до`"
        :placeholder="toPlaceholder"
        :min="min"
        :max="max"
        :step="step"
        :error="toError"
      />
    </div>
    <span v-if="hint" :id="hintId" class="ui-field__hint">{{ hint }}</span>
  </fieldset>
</template>

<style scoped>
.ui-range {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.ui-range > legend {
  padding: 0;
  margin-bottom: 6px;
}

.ui-range__fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm);
  align-items: start;
}
</style>
