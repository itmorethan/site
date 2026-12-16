<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'

/** «Back to the list» link above a page title. Prefer PageHeader crumbs when the page has a clear parent. */
const { to } = defineProps<{ to: RouteLocationRaw }>()
</script>

<template>
  <RouterLink class="ui-back" :to="to">
    <AppIcon name="arrowLeft" :size="16" />
    <slot />
  </RouterLink>
</template>

<style scoped>
.ui-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-s);
  line-height: var(--line-height-s);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.ui-back:hover {
  color: var(--color-primary-text);
  text-decoration: none;
}
</style>
