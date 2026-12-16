<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

const {
  icon,
  label,
  variant = 'plain',
  size = 'md',
  count = undefined,
  to = undefined,
  disabled = false,
  pressed = undefined,
} = defineProps<{
  icon: IconName
  /** Required: icon-only controls must have an accessible name. */
  label: string
  variant?: 'plain' | 'stroke' | 'primary'
  size?: 'sm' | 'md'
  /** Unread counter in the corner (hidden when 0 or undefined). */
  count?: number
  to?: RouteLocationRaw
  disabled?: boolean
  pressed?: boolean
}>()
</script>

<template>
  <component
    :is="to ? RouterLink : 'button'"
    :to="to"
    :type="to ? undefined : 'button'"
    class="ui-iconbtn"
    :data-variant="variant"
    :data-size="size"
    :aria-label="count ? `${label}: ${count}` : label"
    :title="label"
    :disabled="to ? undefined : disabled"
    :aria-pressed="pressed"
  >
    <AppIcon :name="icon" :size="size === 'sm' ? 16 : 20" />
    <span v-if="count" class="ui-iconbtn__count" aria-hidden="true">{{ count > 99 ? '99+' : count }}</span>
  </component>
</template>

<style scoped>
.ui-iconbtn {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  border: 1px solid transparent;
  border-radius: var(--radius-m);
  background: transparent;
  color: var(--color-icon);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.ui-iconbtn[data-size='md'] {
  width: 36px;
  height: 36px;
}

.ui-iconbtn[data-size='sm'] {
  width: 28px;
  height: 28px;
}

.ui-iconbtn:hover:not(:disabled) {
  background: var(--color-surface-hover);
  color: var(--color-text);
  text-decoration: none;
}

.ui-iconbtn[data-variant='stroke'] {
  border-color: var(--color-border-strong);
}

.ui-iconbtn[data-variant='primary'] {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.ui-iconbtn[data-variant='primary']:hover:not(:disabled) {
  background: var(--color-primary-hover);
  color: var(--color-on-primary);
}

.ui-iconbtn[aria-pressed='true'] {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.ui-iconbtn:disabled {
  cursor: not-allowed;
  color: var(--color-text-disabled);
}

.ui-iconbtn__count {
  position: absolute;
  top: 2px;
  right: 0;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border: 2px solid var(--color-surface);
  border-radius: var(--radius-pill);
  box-sizing: content-box;
  background: var(--color-danger-fill);
  color: var(--color-on-danger);
  font: var(--font-weight-bold) var(--font-size-2xs) / 16px var(--font-sans);
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
