<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

/** «1 – 12 из 48» on the left, pages on the right. Pages are zero-based in the API, one-based on screen. */
const {
  page,
  totalPages,
  totalElements = undefined,
  pageSize = undefined,
  noun = 'элементов',
} = defineProps<{
  page: number
  totalPages: number
  totalElements?: number
  /** With pageSize the range «1 – 12 из 48» is shown, otherwise «Всего: 48». */
  pageSize?: number
  /** Genitive plural for the range line: «вакансий», «откликов». */
  noun?: string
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

const summary = computed(() => {
  if (totalElements === undefined) return null
  if (!pageSize) return `Всего: ${totalElements}`
  const from = totalElements === 0 ? 0 : page * pageSize + 1
  const to = Math.min(totalElements, (page + 1) * pageSize)
  return `${from} – ${to} из ${totalElements} ${noun}`
})
</script>

<template>
  <nav v-if="totalPages > 1 || summary" class="ui-pagination" aria-label="Страницы">
    <span v-if="summary" class="ui-pagination__summary">{{ summary }}</span>
    <div v-if="totalPages > 1" class="ui-pagination__pages">
      <button
        type="button"
        class="ui-pagination__btn"
        :disabled="page <= 0"
        aria-label="Предыдущая страница"
        @click="emit('update:page', page - 1)"
      >
        <AppIcon name="chevronLeft" :size="16" />
      </button>
      <template v-for="(item, idx) in visiblePages" :key="`${item}-${idx}`">
        <span v-if="item === 'ellipsis'" class="ui-pagination__dots" aria-hidden="true">…</span>
        <button
          v-else
          type="button"
          class="ui-pagination__btn"
          :aria-current="item === page ? 'page' : undefined"
          @click="emit('update:page', item)"
        >
          {{ item + 1 }}
        </button>
      </template>
      <button
        type="button"
        class="ui-pagination__btn"
        :disabled="page >= totalPages - 1"
        aria-label="Следующая страница"
        @click="emit('update:page', page + 1)"
      >
        <AppIcon name="chevronRight" :size="16" />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.ui-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  margin-top: var(--space-ml);
}

.ui-pagination__summary {
  font-size: var(--font-size-s);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.ui-pagination__pages {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  margin-left: auto;
}

.ui-pagination__btn {
  display: inline-grid;
  place-items: center;
  min-width: 32px;
  height: 32px;
  padding: 0 var(--space-xs);
  border: 0;
  border-radius: var(--radius-m);
  background: transparent;
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.ui-pagination__btn:hover:not(:disabled) {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.ui-pagination__btn[aria-current='page'] {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.ui-pagination__btn:disabled {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}

.ui-pagination__dots {
  padding: 0 var(--space-xs);
  color: var(--color-text-muted);
}
</style>
