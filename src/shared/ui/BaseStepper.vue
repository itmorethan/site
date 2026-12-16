<script setup lang="ts">
import { useId } from 'vue'
import AppIcon from './AppIcon.vue'

/** Number stepper «− 7 +». The value can also be typed. Used for scoring metrics. */
const model = defineModel<number>({ default: 0 })

const {
  label = undefined,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  inline = true,
} = defineProps<{
  /** Visible label. Inline: label on the left, control on the right (scoring forms). */
  label?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  inline?: boolean
}>()

const id = useId()

function clamp(value: number): number {
  if (Number.isNaN(value)) return min
  return Math.min(max, Math.max(min, value))
}

function change(delta: number) {
  model.value = clamp(model.value + delta)
}

function onInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  if (raw === '') return
  model.value = clamp(Number(raw))
}

function onBlur(event: Event) {
  ;(event.target as HTMLInputElement).value = String(model.value)
}
</script>

<template>
  <div class="ui-stepper-field" :data-inline="inline || undefined">
    <label v-if="label" class="ui-stepper-field__label" :for="id">{{ label }}</label>
    <div class="ui-stepper" :data-disabled="disabled || undefined">
      <button
        type="button"
        class="ui-stepper__btn"
        :disabled="disabled || model <= min"
        :aria-label="label ? `${label}: меньше` : 'Меньше'"
        @click="change(-step)"
      >
        <AppIcon name="minus" :size="16" />
      </button>
      <input
        :id="id"
        class="ui-stepper__value"
        type="text"
        inputmode="numeric"
        :value="model"
        :disabled="disabled"
        role="spinbutton"
        :aria-valuemin="min"
        :aria-valuemax="max"
        :aria-valuenow="model"
        @input="onInput"
        @blur="onBlur"
        @keydown.up.prevent="change(step)"
        @keydown.down.prevent="change(-step)"
      />
      <button
        type="button"
        class="ui-stepper__btn"
        :disabled="disabled || model >= max"
        :aria-label="label ? `${label}: больше` : 'Больше'"
        @click="change(step)"
      >
        <AppIcon name="plus" :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.ui-stepper-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ui-stepper-field[data-inline] {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-m);
}

.ui-stepper-field:not([data-inline]) .ui-stepper-field__label {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.ui-stepper {
  display: inline-flex;
  flex: none;
  height: 32px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-m);
  background: var(--color-surface);
}

.ui-stepper:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.ui-stepper__btn {
  width: 32px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: var(--radius-m);
  background: none;
  color: var(--color-icon);
  cursor: pointer;
}

.ui-stepper__btn:hover:not(:disabled) {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.ui-stepper__btn:disabled {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}

.ui-stepper__value {
  width: 48px;
  border: 0;
  border-left: 1px solid var(--color-border);
  border-right: 1px solid var(--color-border);
  background: none;
  text-align: center;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-m);
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.ui-stepper__value:focus {
  outline: none;
}
</style>
