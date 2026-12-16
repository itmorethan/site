<script setup lang="ts">
/** On/off switch for settings that apply immediately (notifications, visibility). */
const model = defineModel<boolean>({ default: false })

const { label, disabled = false } = defineProps<{
  label: string
  disabled?: boolean
}>()
</script>

<template>
  <label class="ui-toggle" :data-disabled="disabled || undefined">
    <input v-model="model" class="ui-toggle__input" type="checkbox" role="switch" :disabled="disabled" />
    <span>{{ label }}</span>
  </label>
</template>

<style scoped>
.ui-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.ui-toggle[data-disabled] {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}

.ui-toggle__input {
  appearance: none;
  position: relative;
  flex: none;
  width: 36px;
  height: 20px;
  margin: 0;
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
  cursor: inherit;
  transition: background-color var(--duration) var(--ease-out);
}

.ui-toggle__input::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--color-on-primary);
  box-shadow: var(--shadow-knob);
  transition: transform var(--duration) var(--ease-out);
}

.ui-toggle__input:checked {
  background: var(--color-primary);
}

.ui-toggle__input:checked::after {
  transform: translateX(16px);
}

.ui-toggle__input:disabled {
  opacity: 0.5;
}
</style>
