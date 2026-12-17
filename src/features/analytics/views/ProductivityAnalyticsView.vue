<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { roleDisplayLabel } from '@/app/navigation'
import { usePersonsStatistics } from '@/features/analytics/queries'
import type { ActivityMetrics, PersonStatistics, ProductivityPoint } from '@/features/analytics/types'
import { usePersons } from '@/features/persons/queries'
import { useTeamMembers, useTeams } from '@/features/teams/queries'
import { ApiError } from '@/shared/api/http'
import type { Granularity, Person } from '@/shared/api/types'
import {
  BaseButton,
  BaseCard,
  BaseDateInput,
  BaseSelect,
  EmptyState,
  PageHeader,
  StatusBadge,
  type SelectOption,
} from '@/shared/ui'
import { formatDate } from '@/shared/utils/format'

const GITHUB_ROLES = new Set(['DEVELOPER', 'TEAM_LEAD'])

function toDateInput(daysOffset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  return date.toISOString().slice(0, 10)
}

function activitySum(metrics: ActivityMetrics): number {
  return metrics.countCommits + metrics.countOpenedPr + metrics.countClosedPr + metrics.countReviewedPr
}

const from = ref(toDateInput(-30))
const to = ref(toDateInput(-1))
const granularity = ref<Granularity>('DAY')
const teamId = ref('')
const personId = ref('')

const teamsQuery = useTeams({ size: 100 })
const teamMembersQuery = useTeamMembers(teamId, undefined, computed(() => Boolean(teamId.value)))
const allPersonsQuery = usePersons({ size: 100 }, computed(() => !teamId.value))

const scopeMembers = computed<Person[]>(() => {
  const source = teamId.value
    ? (teamMembersQuery.data.value ?? [])
    : (allPersonsQuery.data.value?.content ?? [])
  return source
    .filter((member) => GITHUB_ROLES.has(member.role))
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
})

watch(scopeMembers, (members) => {
  if (personId.value && !members.some((member) => member.id === personId.value)) {
    personId.value = ''
  }
})

const teamOptions = computed<SelectOption[]>(() =>
  (teamsQuery.data.value?.content ?? []).map((team) => ({
    value: team.id,
    label: `${team.name} (${team.company.name})`,
  })),
)

const personOptions = computed<SelectOption[]>(() =>
  scopeMembers.value.map((member) => ({
    value: member.id,
    label: `${member.name} — ${roleDisplayLabel[member.role]}`,
  })),
)

const granularityOptions: SelectOption[] = [
  { value: 'DAY', label: 'По дням' },
  { value: 'WEEK', label: 'По неделям' },
  { value: 'MONTH', label: 'По месяцам' },
]

const invalidRange = computed(() => Boolean(from.value && to.value && from.value > to.value))

const targetMembers = computed<Person[]>(() => {
  if (personId.value) {
    const selected = scopeMembers.value.find((member) => member.id === personId.value)
    return selected ? [selected] : []
  }
  return scopeMembers.value
})

const targetPersonIds = computed(() => targetMembers.value.map((member) => member.id))

const analyticsQuery = computed(() => ({
  from: from.value,
  to: to.value,
  granularity: granularity.value,
}))

const statsQueries = usePersonsStatistics(targetPersonIds, analyticsQuery)

const membersLoading = computed(() =>
  teamId.value ? teamMembersQuery.isPending.value : allPersonsQuery.isPending.value,
)

const membersError = computed(() => {
  const err = teamId.value ? teamMembersQuery.error.value : allPersonsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить список сотрудников'
})

const statsLoading = computed(
  () => targetPersonIds.value.length > 0 && statsQueries.value.every((q) => q.isPending),
)

const loadedStats = computed<PersonStatistics[]>(() =>
  statsQueries.value
    .map((q) => q.data)
    .filter((item): item is PersonStatistics => item !== undefined),
)

const failedCount = computed(() => statsQueries.value.filter((q) => q.isError).length)

const allStatsFailed = computed(
  () => targetPersonIds.value.length > 0 && loadedStats.value.length === 0 && failedCount.value === targetPersonIds.value.length,
)

const firstStatsError = computed(() => {
  const err = statsQueries.value.find((q) => q.error)?.error
  if (!err) return 'Не удалось загрузить статистику продуктивности'
  return err instanceof ApiError ? err.message : 'Не удалось загрузить статистику продуктивности'
})

const totals = computed<ActivityMetrics>(() => {
  const acc: ActivityMetrics = {
    countCommits: 0,
    countOpenedPr: 0,
    countClosedPr: 0,
    countReviewedPr: 0,
  }
  for (const item of loadedStats.value) {
    acc.countCommits += item.totals.countCommits
    acc.countOpenedPr += item.totals.countOpenedPr
    acc.countClosedPr += item.totals.countClosedPr
    acc.countReviewedPr += item.totals.countReviewedPr
  }
  return acc
})

const memberById = computed(() => new Map(scopeMembers.value.map((member) => [member.id, member])))

const memberRows = computed(() =>
  loadedStats.value
    .map((stat) => {
      const person = memberById.value.get(stat.person.id)
      return {
        person: stat.person,
        teamName: person?.team?.name ?? '—',
        githubUsername: person?.githubUsername ?? null,
        totals: stat.totals,
        totalActivity: activitySum(stat.totals),
      }
    })
    .sort((a, b) => b.totalActivity - a.totalActivity || a.person.name.localeCompare(b.person.name, 'ru')),
)

const aggregatedPoints = computed<ProductivityPoint[]>(() => {
  const byPeriod = new Map<string, ProductivityPoint>()
  for (const stat of loadedStats.value) {
    for (const point of stat.points) {
      const existing = byPeriod.get(point.periodStart)
      if (existing) {
        existing.countCommits += point.countCommits
        existing.countOpenedPr += point.countOpenedPr
        existing.countClosedPr += point.countClosedPr
        existing.countReviewedPr += point.countReviewedPr
      } else {
        byPeriod.set(point.periodStart, { ...point })
      }
    }
  }
  return Array.from(byPeriod.values()).sort((a, b) => a.periodStart.localeCompare(b.periodStart))
})

const maxActivity = computed(() => Math.max(1, ...aggregatedPoints.value.map(activitySum)))

const membersMeta = computed(() => {
  const count = memberRows.value.length
  if (failedCount.value > 0) {
    return `${count} загружено · ${failedCount.value} с ошибкой`
  }
  return `${count}`
})
</script>

<template>
  <div class="page">
    <PageHeader
      title="Продуктивность"
      subtitle="GitHub-метрики команд и сотрудников за выбранный период: коммиты, pull requests и код-ревью."
    />

    <BaseCard padding="sm" class="filters-card">
      <div class="filters-grid">
        <BaseDateInput v-model="from" label="Дата с" />
        <BaseDateInput v-model="to" label="Дата по" />
        <BaseSelect v-model="granularity" label="Гранулярность" :options="granularityOptions" />
        <BaseSelect v-model="teamId" label="Команда" placeholder="Все команды" :options="teamOptions" />
        <BaseSelect v-model="personId" label="Сотрудник" placeholder="Все сотрудники" :options="personOptions" />
      </div>
    </BaseCard>

    <EmptyState
      v-if="invalidRange"
      icon="alertCircle"
      title="Некорректный период"
      description="Дата начала периода не может быть позже даты окончания."
    />
    <EmptyState v-else-if="membersError" tone="danger" title="Ошибка загрузки" :description="membersError" />
    <EmptyState v-else-if="membersLoading || statsLoading" title="Загрузка метрик продуктивности…" />
    <EmptyState
      v-else-if="!targetMembers.length"
      icon="users"
      title="Нет сотрудников с метриками"
      description="В выбранной выборке нет разработчиков и тимлидов."
    />
    <EmptyState v-else-if="allStatsFailed" tone="danger" title="Ошибка загрузки" :description="firstStatsError" />

    <div v-else class="stack">
      <div class="kpi-grid">
        <BaseCard class="kpi-card">
          <div class="muted">Коммиты</div>
          <div class="kpi-value kpi-value--primary tnum">{{ totals.countCommits }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Открытые PR</div>
          <div class="kpi-value tnum">{{ totals.countOpenedPr }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Закрытые PR</div>
          <div class="kpi-value kpi-value--success tnum">{{ totals.countClosedPr }}</div>
        </BaseCard>
        <BaseCard class="kpi-card">
          <div class="muted">Ревью PR</div>
          <div class="kpi-value tnum">{{ totals.countReviewedPr }}</div>
        </BaseCard>
      </div>

      <BaseCard v-if="!personId" title="Вклад сотрудников" :meta="membersMeta" padding="none">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Сотрудник</th>
                <th>Роль</th>
                <th v-if="!teamId">Команда</th>
                <th class="r">Коммиты</th>
                <th class="r">Открыто PR</th>
                <th class="r">Закрыто PR</th>
                <th class="r">Ревью PR</th>
                <th class="r">Всего</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in memberRows" :key="row.person.id">
                <td>
                  <div class="member-name">
                    <strong>{{ row.person.name }}</strong>
                    <span v-if="row.githubUsername" class="muted t-small mono">@{{ row.githubUsername }}</span>
                  </div>
                </td>
                <td><StatusBadge outline :label="roleDisplayLabel[row.person.role]" /></td>
                <td v-if="!teamId" class="muted">{{ row.teamName }}</td>
                <td class="r tnum">{{ row.totals.countCommits }}</td>
                <td class="r tnum">{{ row.totals.countOpenedPr }}</td>
                <td class="r tnum">{{ row.totals.countClosedPr }}</td>
                <td class="r tnum">{{ row.totals.countReviewedPr }}</td>
                <td class="r tnum"><strong>{{ row.totalActivity }}</strong></td>
                <td class="r">
                  <BaseButton
                    size="sm"
                    variant="secondary"
                    :to="{ name: 'person-analytics', params: { personId: row.person.id } }"
                  >
                    Подробнее
                  </BaseButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </BaseCard>

      <BaseCard title="Динамика по периодам" padding="none">
        <div v-if="!aggregatedPoints.length" class="empty-block muted">За выбранный период активности нет.</div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Период</th>
                <th class="r">Коммиты</th>
                <th class="r">Открыто PR</th>
                <th class="r">Закрыто PR</th>
                <th class="r">Ревью PR</th>
                <th>Активность</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="point in aggregatedPoints" :key="point.periodStart">
                <td><strong>{{ formatDate(point.periodStart) }}</strong></td>
                <td class="r tnum">{{ point.countCommits }}</td>
                <td class="r tnum">{{ point.countOpenedPr }}</td>
                <td class="r tnum">{{ point.countClosedPr }}</td>
                <td class="r tnum">{{ point.countReviewedPr }}</td>
                <td class="bar-cell">
                  <div class="bar-track">
                    <div
                      class="bar-fill"
                      :style="{ width: `${Math.round((activitySum(point) / maxActivity) * 100)}%` }"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.filters-card {
  margin-bottom: var(--space-l);
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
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
  font-family: var(--font-display), serif;
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-2xl);
}

.kpi-value--primary {
  color: var(--color-primary-text);
}

.kpi-value--success {
  color: var(--color-success);
}

.member-name {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.empty-block {
  padding: var(--space-ml);
}

.bar-cell {
  min-width: 140px;
}

.bar-track {
  height: var(--space-s);
  border-radius: var(--radius-pill);
  background: var(--color-surface-subtle);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
}

@media (max-width: 1100px) {
  .filters-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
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
