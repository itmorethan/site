<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { Contest } from '@/api/types'
import { BaseButton, BaseCard, EmptyState, PaginationBar, StatusBadge, type BadgeTone } from '@/components/ui'
import { useContests } from '@/composables/useContests'
import { formatDateTime, formatIsoDuration } from '@/utils/format'

const page = ref(0)
const filter = computed(() => ({ page: page.value, size: 12, sort: 'scheduledTime', order: 'desc' as const }))
const contestsQuery = useContests(filter)

const contests = computed(() => contestsQuery.data.value?.content ?? [])
const totalElements = computed(() => contestsQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => contestsQuery.data.value?.totalPages ?? 0)
const loading = computed(() => contestsQuery.isPending.value)
const errorMessage = computed(() => {
  const err = contestsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить контесты'
})

function contestState(contest: Contest): { label: string; tone: BadgeTone } {
  const now = Date.now()
  const start = new Date(contest.scheduledTime).getTime()
  const end = new Date(contest.endTime).getTime()
  if (now < start) return { label: 'Запланирован', tone: 'info' }
  if (now <= end) return { label: 'Идёт сейчас', tone: 'success' }
  return { label: 'Завершён', tone: 'neutral' }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Контесты</h1>
    </div>

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка контестов…" />
    <EmptyState v-else-if="!contests.length" title="Контестов пока нет" description="Доступные тестовые контесты появятся здесь." />

    <div v-else class="stack">
      <BaseCard v-for="contest in contests" :key="contest.id" tag="article" interactive class="contest-card">
        <div class="contest-card__top">
          <div>
            <RouterLink class="contest-card__title" :to="{ name: 'contest-solve', params: { contestId: contest.id } }">
              {{ contest.name }}
            </RouterLink>
            <div class="muted">
              {{ formatDateTime(contest.scheduledTime) }} — {{ formatDateTime(contest.endTime) }}
              · длительность {{ formatIsoDuration(contest.duration) }}
            </div>
          </div>
          <StatusBadge :tone="contestState(contest).tone" :label="contestState(contest).label" />
        </div>

        <div class="row">
          <BaseButton size="sm" variant="primary" :to="{ name: 'contest-solve', params: { contestId: contest.id } }">
            Открыть контест
          </BaseButton>
        </div>
      </BaseCard>

      <PaginationBar
        :page="page"
        :total-pages="totalPages"
        :total-elements="totalElements"
        @update:page="page = $event"
      />
    </div>
  </div>
</template>

<style scoped>
.contest-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.contest-card__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.contest-card__title {
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--color-primary);
}
</style>
