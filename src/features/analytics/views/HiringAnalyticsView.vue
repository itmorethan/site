<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { ApplicationStatus } from '@/shared/api/types'
import { BaseCard, BaseDateInput, BaseSelect, EmptyState, StatusBadge, type SelectOption } from '@/shared/ui'
import { useHiringStatistics } from '@/features/analytics/queries'
import { useTeams } from '@/features/teams/queries'
import { applicationStatusLabel, applicationStatusTone } from '@/shared/utils/format'

const STATUSES: ApplicationStatus[] = ['NEW', 'REVIEW', 'CONTEST', 'INTERVIEW', 'OFFER', 'REJECTED']

function toDateInput(daysOffset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  return date.toISOString().slice(0, 10)
}

const from = ref(toDateInput(-30))
const to = ref(toDateInput(0))
const teamId = ref('')

const query = computed(() => ({
  from: from.value,
  to: to.value,
  teamId: teamId.value || undefined,
}))

const statsQuery = useHiringStatistics(query)
const teamsQuery = useTeams({ size: 100 })

const stats = computed(() => statsQuery.data.value ?? null)
const loading = computed(() => statsQuery.isPending.value)
const errorMessage = computed(() => {
  const err = statsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить статистику найма'
})

const teamOptions = computed<SelectOption[]>(() =>
  (teamsQuery.data.value?.content ?? []).map((t) => ({ value: t.id, label: `${t.name} (${t.company.name})` })),
)

const statusBreakdown = computed(() => {
  const total = stats.value?.applications.total ?? 0
  const map = stats.value?.applications.byStatus ?? {}
  return STATUSES.map((status) => {
    const count = map[status] ?? 0
    const percent = total > 0 ? Math.round((count / total) * 100) : 0
    return { status, count, percent }
  })
})
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1>Аналитика найма</h1>
        <p class="muted subtitle">Воронка вакансий и распределение откликов кандидатов за выбранный период.</p>
      </div>
    </div>

    <BaseCard padding="sm" class="filters-card">
      <div class="filters-grid">
        <BaseDateInput v-model="from" label="Дата с" />
        <BaseDateInput v-model="to" label="Дата по" />
        <BaseSelect v-model="teamId" label="Команда" placeholder="Все команды" :options="teamOptions" />
      </div>
    </BaseCard>

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка аналитики…" />

    <div v-else-if="stats" class="stack">
      <div class="kpi-grid">
        <BaseCard class="kpi-card">
          <div class="muted">Открытые вакансии</div>
          <div class="kpi-value kpi-value--success">{{ stats.openVacancies }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Закрытые вакансии</div>
          <div class="kpi-value">{{ stats.closedVacancies }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Всего откликов</div>
          <div class="kpi-value kpi-value--primary">{{ stats.applications.total }}</div>
        </BaseCard>
      </div>

      <BaseCard padding="lg" class="stack">
        <h2>Воронка откликов по статусам</h2>
        <div class="stack-sm">
          <div v-for="item in statusBreakdown" :key="item.status" class="funnel-row">
            <div class="funnel-row__top">
              <StatusBadge :tone="applicationStatusTone[item.status]" :label="applicationStatusLabel[item.status]" />
              <span><strong>{{ item.count }}</strong> <span class="muted">({{ item.percent }}%)</span></span>
            </div>
            <div class="funnel-track">
              <div class="funnel-fill" :style="{ width: `${item.percent}%` }" />
            </div>
          </div>
        </div>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.subtitle {
  margin: var(--space-xs) 0 0;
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-m);
}

.kpi-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.kpi-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
}

.kpi-value--primary {
  color: var(--color-primary);
}

.kpi-value--success {
  color: var(--color-success);
}

.funnel-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.funnel-row__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
}

.funnel-track {
  height: 10px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-subtle);
  overflow: hidden;
}

.funnel-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  transition: width 0.2s ease;
}

@media (max-width: 720px) {
  .filters-grid,
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
