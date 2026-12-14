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
  <component :is="tag" class="ui-card" :data-padding="padding" :data-interactive="interactive || undefined">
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

.ui-card[data-padding='none'] {
  padding: 0;
}

.ui-card[data-padding='sm'] {
  padding: var(--space-m);
}

.ui-card[data-padding='md'] {
  padding: var(--space-l);
}

.ui-card[data-padding='lg'] {
  padding: var(--space-xl);
}

.ui-card[data-interactive='true']:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card-hover);
}
</style>
