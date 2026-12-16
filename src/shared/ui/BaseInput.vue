<script setup lang="ts">
import { useId } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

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
  icon = undefined,
  iconRight = undefined,
  size = 'md',
  ariaLabel = undefined,
} = defineProps<{
  label?: string
  type?: string
  placeholder?: string
  /** Error text under the field: name the problem and how to fix it. */
  error?: string | null
  hint?: string
  disabled?: boolean
  required?: boolean
  autocomplete?: string
  min?: number | string
  max?: number | string
  step?: number | string
  mono?: boolean
  icon?: IconName
  iconRight?: IconName
  size?: 'sm' | 'md'
  /** Accessible name when there is no visible label (e.g. search fields). */
  ariaLabel?: string
}>()

const id = useId()
</script>

<template>
  <div class="ui-field">
    <label v-if="label" class="ui-field__label" :for="id">
      {{ label }}<span v-if="required" class="ui-field__req" aria-hidden="true">*</span>
    </label>
    <div class="ui-control-wrap">
      <AppIcon v-if="icon" class="ui-control__icon" :name="icon" :size="size === 'sm' ? 16 : 20" />
      <input
        :id="id"
        v-model="model"
        class="ui-control"
        :class="{
          'ui-control--invalid': Boolean(error),
          'ui-control--with-icon': Boolean(icon),
          'ui-control--with-icon-right': Boolean(iconRight),
          'ui-control--sm': size === 'sm',
          mono,
        }"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :autocomplete="autocomplete"
        :min="min"
        :max="max"
        :step="step"
        :aria-label="label ? undefined : ariaLabel"
        :aria-invalid="Boolean(error) || undefined"
        :aria-describedby="error || hint ? `${id}-desc` : undefined"
      />
      <AppIcon
        v-if="iconRight"
        class="ui-control__icon ui-control__icon--right"
        :name="iconRight"
        :size="size === 'sm' ? 16 : 20"
      />
    </div>
    <span v-if="error" :id="`${id}-desc`" class="ui-field__error">
      <AppIcon name="alertCircle" :size="16" />{{ error }}
    </span>
    <span v-else-if="hint" :id="`${id}-desc`" class="ui-field__hint">{{ hint }}</span>
  </div>
</template>
