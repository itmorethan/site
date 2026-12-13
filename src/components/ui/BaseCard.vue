<script setup lang="ts">
const {
  padding = 'md',
  interactive = false,
  tag = 'div',
} = defineProps<{
  padding?: 'none' | 'sm' | 'md' | 'lg'
  interactive?: boolean
  tag?: 'div' | 'section' | 'article' | 'aside'
}>()
</script>

<template>
  <component :is="tag" class="ui-card" :class="[`ui-card--pad-${padding}`, { 'ui-card--interactive': interactive }]">
    <slot />
  </component>
</template>

<style scoped>
.ui-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-l);
  box-shadow: var(--shadow-card);
  transition: box-shadow 0.15s ease, border-color 0.15s ease;
}

.ui-card--pad-none {
  padding: 0;
}

.ui-card--pad-sm {
  padding: var(--space-m);
}

.ui-card--pad-md {
  padding: var(--space-l);
}

.ui-card--pad-lg {
  padding: var(--space-xl);
}

.ui-card--interactive:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card-hover);
}
</style>
