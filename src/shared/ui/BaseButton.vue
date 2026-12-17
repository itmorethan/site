<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

/**
 * primary — the one main action of a screen or panel (blue fill)
 * secondary — any other action (white, stroked)
 * tertiary — low-emphasis text action: «Сбросить», «Подробнее» (`ghost` is a legacy alias)
 * quaternary — auxiliary action on a gray fill
 * danger — destructive action, outlined; kept apart from the primary action
 * danger-solid — confirmation of a destructive action inside a modal only
 */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'quaternary' | 'danger' | 'danger-solid' | 'ghost'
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
  icon = undefined,
  iconRight = undefined,
} = defineProps<{
  variant?: ButtonVariant
  size?: ButtonSize
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  block?: boolean
  to?: RouteLocationRaw
  href?: string
  /** Icon before the label. */
  icon?: IconName
  /** Icon after the label (chevrons, external links). */
  iconRight?: IconName
}>()

const resolvedVariant = computed(() => (variant === 'ghost' ? 'tertiary' : variant))
const iconSize = computed(() => (size === 'sm' ? 16 : 20))
</script>

<template>
  <RouterLink
    v-if="to && !disabled"
    :to="to"
    class="ui-btn"
    :data-variant="resolvedVariant"
    :data-size="size"
    :data-block="block || undefined"
  >
    <AppIcon v-if="icon" :name="icon" :size="iconSize" />
    <slot />
    <AppIcon v-if="iconRight" :name="iconRight" :size="iconSize" />
  </RouterLink>
  <a
    v-else-if="href && !disabled"
    :href="href"
    class="ui-btn"
    :data-variant="resolvedVariant"
    :data-size="size"
    :data-block="block || undefined"
  >
    <AppIcon v-if="icon" :name="icon" :size="iconSize" />
    <slot />
    <AppIcon v-if="iconRight" :name="iconRight" :size="iconSize" />
  </a>
  <button
    v-else
    :type="type"
    class="ui-btn"
    :data-variant="resolvedVariant"
    :data-size="size"
    :data-block="block || undefined"
    :data-loading="loading || undefined"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <span class="ui-btn__content">
      <AppIcon v-if="icon" :name="icon" :size="iconSize" />
      <slot />
      <AppIcon v-if="iconRight" :name="iconRight" :size="iconSize" />
    </span>
    <span v-if="loading" class="ui-btn__spinner" aria-hidden="true" />
  </button>
</template>

<style scoped>
.ui-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-s);
  border: 1px solid transparent;
  border-radius: var(--radius-m);
  font-family: var(--font-sans);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.ui-btn:hover {
  text-decoration: none;
}

.ui-btn__content {
  display: inline-flex;
  align-items: center;
  gap: inherit;
}

.ui-btn[data-size='md'] {
  height: 36px;
  padding: 0 var(--space-m);
  font-size: var(--font-size-m);
  line-height: var(--line-height-s);
}

.ui-btn[data-size='sm'] {
  height: 28px;
  padding: 0 var(--space-sm);
  gap: 6px;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
}

.ui-btn[data-block='true'] {
  width: 100%;
}

/* primary */
.ui-btn[data-variant='primary'] {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
.ui-btn[data-variant='primary']:hover:not(:disabled) {
  background: var(--color-primary-hover);
}
.ui-btn[data-variant='primary']:active:not(:disabled) {
  background: var(--color-primary-active);
}

/* secondary */
.ui-btn[data-variant='secondary'] {
  background: var(--color-surface);
  border-color: var(--color-border-strong);
  color: var(--color-text);
}
.ui-btn[data-variant='secondary']:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary-text);
}
.ui-btn[data-variant='secondary']:active:not(:disabled) {
  background: var(--color-primary-soft);
}

/* tertiary */
.ui-btn[data-variant='tertiary'] {
  background: transparent;
  color: var(--color-primary-text);
}
.ui-btn[data-variant='tertiary'][data-size='md'] {
  padding: 0 var(--space-s);
}
.ui-btn[data-variant='tertiary'][data-size='sm'] {
  padding: 0 6px;
}
.ui-btn[data-variant='tertiary']:hover:not(:disabled) {
  background: var(--color-primary-soft);
}

/* quaternary */
.ui-btn[data-variant='quaternary'] {
  background: var(--color-surface-hover);
  color: var(--color-text);
}
.ui-btn[data-variant='quaternary']:hover:not(:disabled) {
  background: var(--color-border);
}

/* danger */
.ui-btn[data-variant='danger'] {
  background: var(--color-surface);
  border-color: var(--color-border-strong);
  color: var(--color-danger);
}
.ui-btn[data-variant='danger']:hover:not(:disabled) {
  border-color: var(--color-danger-strong);
  background: var(--color-danger-soft);
}

/* danger-solid */
.ui-btn[data-variant='danger-solid'] {
  background: var(--color-danger-fill);
  color: var(--color-on-danger);
}
.ui-btn[data-variant='danger-solid']:hover:not(:disabled) {
  background: var(--color-danger-fill-hover);
}

/* disabled */
.ui-btn:disabled {
  cursor: not-allowed;
  background: var(--color-surface-subtle);
  border-color: var(--color-border);
  color: var(--color-text-disabled);
}
.ui-btn[data-variant='primary']:disabled {
  background: var(--color-primary-muted);
  border-color: transparent;
  color: var(--color-surface);
}
.ui-btn[data-variant='tertiary']:disabled {
  background: transparent;
  border-color: transparent;
}

/* loading: keep the width, swap the label for a spinner */
.ui-btn[data-loading='true'] {
  cursor: progress;
}
.ui-btn[data-loading='true'] .ui-btn__content {
  visibility: hidden;
}
.ui-btn[data-variant='primary'][data-loading='true'] {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
.ui-btn__spinner {
  position: absolute;
  width: 16px;
  height: 16px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: ui-spin 0.7s linear infinite;
}
</style>
