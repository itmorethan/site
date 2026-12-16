<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { Granularity } from '@/shared/api/types'
import { BackLink, BaseCard, BaseDateInput, BaseSelect, EmptyState, StatusBadge, type SelectOption } from '@/shared/ui'
import { usePersonStatistics } from '@/features/analytics/queries'
import { useSession } from '@/features/auth/useSession'
import { roleDisplayLabel } from '@/app/navigation'
import { formatDate } from '@/shared/utils/format'

const { personId = undefined } = defineProps<{ personId?: string }>()

const { person } = useSession()
const targetPersonId = computed(() => personId ?? person.value?.id ?? '')

function toDateInput(daysOffset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  return date.toISOString().slice(0, 10)
}

const from = ref(toDateInput(-30))
const to = ref(toDateInput(-1))
const granularity = ref<Granularity>('DAY')

const query = computed(() => ({
  from: from.value,
  to: to.value,
  granularity: granularity.value,
}))

const statsQuery = usePersonStatistics(targetPersonId, query)

const stats = computed(() => statsQuery.data.value ?? null)
const loading = computed(() => statsQuery.isPending.value)
const errorMessage = computed(() => {
  const err = statsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить статистику продуктивности'
})

const granularityOptions: SelectOption[] = [
  { value: 'DAY', label: 'По дням' },
  { value: 'WEEK', label: 'По неделям' },
  { value: 'MONTH', label: 'По месяцам' },
]

const maxActivity = computed(() => {
  const points = stats.value?.points ?? []
  return Math.max(
    1,
    ...points.map((p) => p.countCommits + p.countOpenedPr + p.countClosedPr + p.countReviewedPr),
  )
})
</script>

<template>
  <div class="page">
    <div v-if="personId" class="back-link">
      <BackLink :to="{ name: 'persons' }">К списку сотрудников</BackLink>
    </div>

    <div class="page-header">
      <div>
        <h1>{{ personId ? `Аналитика: ${stats?.person.name ?? 'Сотрудник'}` : 'Моя аналитика продуктивности' }}</h1>
        <div v-if="stats" class="row subtitle">
          <StatusBadge outline :label="roleDisplayLabel[stats.person.role]" />
          <span class="muted">GitHub-метрики: коммиты, pull requests и код-ревью</span>
        </div>
      </div>
    </div>

    <BaseCard padding="sm" class="filters-card">
      <div class="filters-grid">
        <BaseDateInput v-model="from" label="Дата с" />
        <BaseDateInput v-model="to" label="Дата по" />
        <BaseSelect v-model="granularity" label="Гранулярность" :options="granularityOptions" />
      </div>
    </BaseCard>

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка статистики…" />

    <div v-else-if="stats" class="stack">
      <div class="kpi-grid">
        <BaseCard class="kpi-card">
          <div class="muted">Коммиты</div>
          <div class="kpi-value kpi-value--primary">{{ stats.totals.countCommits }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Открытые PR</div>
          <div class="kpi-value">{{ stats.totals.countOpenedPr }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Закрытые PR</div>
          <div class="kpi-value kpi-value--success">{{ stats.totals.countClosedPr }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Ревью PR</div>
          <div class="kpi-value">{{ stats.totals.countReviewedPr }}</div>
        </BaseCard>
      </div>

      <BaseCard padding="none" class="table-card">
        <div class="table-card__header">
          <h2>Динамика по периодам</h2>
        </div>
        <div v-if="!stats.points.length" class="table-card__empty muted">За выбранный период активности нет.</div>
        <table v-else>
          <thead>
            <tr>
              <th>Период</th>
              <th>Коммиты</th>
              <th>Открыто PR</th>
              <th>Закрыто PR</th>
              <th>Ревью PR</th>
              <th>Активность</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="point in stats.points" :key="point.periodStart">
              <td><strong>{{ formatDate(point.periodStart) }}</strong></td>
              <td>{{ point.countCommits }}</td>
              <td>{{ point.countOpenedPr }}</td>
              <td>{{ point.countClosedPr }}</td>
              <td>{{ point.countReviewedPr }}</td>
              <td class="bar-cell">
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      width: `${Math.round(((point.countCommits + point.countOpenedPr + point.countClosedPr + point.countReviewedPr) / maxActivity) * 100)}%`,
                    }"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.subtitle {
  margin-top: var(--space-xs);
}

.filters-card {
  margin-bottom: var(--space-l);
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-m);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-m);
}

.kpi-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.kpi-value {
  font-size: 30px;
  font-weight: 700;
  line-height: 1.2;
}

.kpi-value--primary {
  color: var(--color-primary);
}

.kpi-value--success {
  color: var(--color-success);
}

.table-card {
  overflow-x: auto;
}

.table-card__header {
  padding: var(--space-l) var(--space-l) var(--space-s);
}

.table-card__header h2 {
  margin: 0;
}

.table-card__empty {
  padding: 0 var(--space-l) var(--space-l);
}

.bar-cell {
  min-width: 140px;
}

.bar-track {
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-subtle);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
}

@media (max-width: 820px) {
  .filters-grid,
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .filters-grid,
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
