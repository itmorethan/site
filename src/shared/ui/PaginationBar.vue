<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from './BaseButton.vue'

const {
  page,
  totalPages,
  totalElements = undefined,
} = defineProps<{
  page: number
  totalPages: number
  totalElements?: number
}>()

const emit = defineEmits<{
  'update:page': [page: number]
}>()

const visiblePages = computed<(number | 'ellipsis')[]>(() => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i)
  }
  const result: (number | 'ellipsis')[] = [0]
  const start = Math.max(1, page - 1)
  const end = Math.min(totalPages - 2, page + 1)
  if (start > 1) result.push('ellipsis')
  for (let i = start; i <= end; i++) result.push(i)
  if (end < totalPages - 2) result.push('ellipsis')
  result.push(totalPages - 1)
  return result
})
</script>

<template>
  <nav v-if="totalPages > 1" class="ui-pagination" aria-label="Навигация по страницам">
    <div class="row">
      <BaseButton size="sm" variant="secondary" :disabled="page <= 0" @click="emit('update:page', page - 1)">
        Назад
      </BaseButton>

      <template v-for="(item, idx) in visiblePages" :key="`${item}-${idx}`">
        <span v-if="item === 'ellipsis'" class="muted ui-pagination__dots">…</span>
        <BaseButton
          v-else
          size="sm"
          :variant="item === page ? 'primary' : 'secondary'"
          @click="emit('update:page', item)"
        >
          {{ item + 1 }}
        </BaseButton>
      </template>

      <BaseButton size="sm" variant="secondary" :disabled="page >= totalPages - 1" @click="emit('update:page', page + 1)">
        Вперёд
      </BaseButton>
    </div>

    <span v-if="totalElements !== undefined" class="muted">Всего: {{ totalElements }}</span>
  </nav>
</template>

<style scoped>
.ui-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  margin-top: var(--space-l);
}

.ui-pagination__dots {
  padding: 0 var(--space-xs);
}
</style>
