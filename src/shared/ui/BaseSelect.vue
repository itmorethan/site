<script setup lang="ts">
import { useId } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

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
  hint = undefined,
  disabled = false,
  required = false,
  icon = undefined,
  size = 'md',
  ariaLabel = undefined,
} = defineProps<{
  label?: string
  options?: SelectOption[]
  placeholder?: string
  error?: string | null
  hint?: string
  disabled?: boolean
  required?: boolean
  icon?: IconName
  size?: 'sm' | 'md'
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
      <select
        :id="id"
        v-model="model"
        class="ui-control"
        :class="{
          'ui-control--invalid': Boolean(error),
          'ui-control--with-icon': Boolean(icon),
          'ui-control--sm': size === 'sm',
        }"
        :disabled="disabled"
        :required="required"
        :aria-label="label ? undefined : ariaLabel"
        :aria-invalid="Boolean(error) || undefined"
      >
        <option v-if="placeholder !== undefined" value="">{{ placeholder }}</option>
        <template v-if="options">
          <option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">
            {{ option.label }}
          </option>
        </template>
        <slot v-else />
      </select>
      <AppIcon class="ui-control__icon ui-control__icon--right" name="chevronDown" :size="16" />
    </div>
    <span v-if="error" class="ui-field__error"><AppIcon name="alertCircle" :size="16" />{{ error }}</span>
    <span v-else-if="hint" class="ui-field__hint">{{ hint }}</span>
  </div>
</template>
