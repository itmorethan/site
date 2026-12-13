<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const {
  variant = 'secondary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  block = false,
  to = undefined,
  href = undefined,
} = defineProps<{
  variant?: ButtonVariant
  size?: ButtonSize
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  block?: boolean
  to?: RouteLocationRaw
  href?: string
}>()
</script>

<template>
  <RouterLink v-if="to" :to="to" class="ui-btn" :data-variant="variant" :data-size="size" :data-block="block || undefined">
    <slot />
  </RouterLink>
  <a v-else-if="href" :href="href" class="ui-btn" :data-variant="variant" :data-size="size" :data-block="block || undefined">
    <slot />
  </a>
  <button
    v-else
    :type="type"
    class="ui-btn"
    :data-variant="variant"
    :data-size="size"
    :data-block="block || undefined"
    :disabled="disabled || loading"
  >
    <span v-if="loading" class="ui-btn__spinner" aria-hidden="true" />
    <slot />
  </button>
</template>

<style scoped>
.ui-btn {
  font: inherit;
  font-weight: 500;
  border-radius: var(--radius-m);
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-s);
  white-space: nowrap;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.ui-btn:hover {
  text-decoration: none;
}

.ui-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-btn[data-size='md'] {
  min-height: 40px;
  padding: 0 var(--space-m);
  font-size: var(--font-size-m);
}

.ui-btn[data-size='sm'] {
  min-height: 32px;
  padding: 0 12px;
  font-size: var(--font-size-s);
  border-radius: var(--radius-s);
}

.ui-btn[data-block='true'] {
  width: 100%;
}

.ui-btn[data-variant='primary'] {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-on-primary);
}

.ui-btn[data-variant='primary']:hover:not(:disabled) {
  background: var(--color-primary-hover);
  border-color: var(--color-primary-hover);
}

.ui-btn[data-variant='secondary'] {
  background: var(--color-surface);
  border-color: var(--color-border-strong);
  color: var(--color-text);
}

.ui-btn[data-variant='secondary']:hover:not(:disabled) {
  background: var(--color-surface-subtle);
}

.ui-btn[data-variant='ghost'] {
  background: transparent;
  border-color: transparent;
  color: var(--color-primary);
}

.ui-btn[data-variant='ghost']:hover:not(:disabled) {
  background: var(--color-primary-soft);
}

.ui-btn[data-variant='danger'] {
  background: var(--color-surface);
  border-color: var(--color-danger);
  color: var(--color-danger);
}

.ui-btn[data-variant='danger']:hover:not(:disabled) {
  background: var(--color-danger-soft);
}

.ui-btn__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: ui-spin 0.6s linear infinite;
}

@keyframes ui-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
