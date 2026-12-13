<script setup lang="ts">
import BaseCard from './BaseCard.vue'

const {
  title,
  description = undefined,
  tone = 'neutral',
} = defineProps<{
  title: string
  description?: string
  tone?: 'neutral' | 'danger'
}>()
</script>

<template>
  <BaseCard class="ui-empty" :class="`ui-empty--${tone}`">
    <h3 class="ui-empty__title">{{ title }}</h3>
    <p v-if="description" class="ui-empty__description">{{ description }}</p>
    <div v-if="$slots.actions" class="ui-empty__actions">
      <slot name="actions" />
    </div>
  </BaseCard>
</template>

<style scoped>
.ui-empty {
  text-align: center;
  padding: var(--space-xl) var(--space-l);
}

.ui-empty__title {
  margin: 0 0 var(--space-xs);
  font-size: var(--font-size-l);
}

.ui-empty--danger .ui-empty__title {
  color: var(--color-danger);
}

.ui-empty__description {
  margin: 0 auto;
  max-width: 480px;
  color: var(--color-text-secondary);
}

.ui-empty__actions {
  margin-top: var(--space-m);
  display: flex;
  justify-content: center;
  gap: var(--space-s);
  flex-wrap: wrap;
}
</style>
