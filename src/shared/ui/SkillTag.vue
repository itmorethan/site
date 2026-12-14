<script setup lang="ts">
const {
  label,
  active = false,
  removable = false,
  clickable = false,
} = defineProps<{
  label: string
  active?: boolean
  removable?: boolean
  clickable?: boolean
}>()

const emit = defineEmits<{
  click: []
  remove: []
}>()
</script>

<template>
  <button
    v-if="clickable"
    type="button"
    class="ui-tag ui-tag--clickable"
    :class="{ 'ui-tag--active': active }"
    @click="emit('click')"
  >
    <span>{{ label }}</span>
  </button>
  <span v-else class="ui-tag" :class="{ 'ui-tag--active': active }">
    <span>{{ label }}</span>
    <button v-if="removable" type="button" class="ui-tag__remove" aria-label="Удалить" @click="emit('remove')">×</button>
  </span>
</template>

<style scoped>
.ui-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-s);
  font: inherit;
  font-size: var(--font-size-s);
  line-height: 1.3;
  border: 1px solid transparent;
  background: var(--color-surface-subtle);
  color: var(--color-text);
}

.ui-tag--clickable {
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.ui-tag--clickable:hover {
  border-color: var(--color-border-strong);
}

.ui-tag--active {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.ui-tag__remove {
  border: none;
  background: none;
  color: inherit;
  font-size: 16px;
  line-height: 1;
  padding: 0;
  cursor: pointer;
  opacity: 0.7;
}

.ui-tag__remove:hover {
  opacity: 1;
}
</style>
