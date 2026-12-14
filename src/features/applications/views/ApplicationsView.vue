<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ApiError } from '@/shared/api/http'
import type { ApplicationFilter } from '@/features/applications/api/applications'
import type { ApplicationStatus } from '@/shared/api/types'
import {
  BaseButton,
  BaseCard,
  BaseInput,
  BaseSelect,
  EmptyState,
  PaginationBar,
  SkillTag,
  StatusBadge,
  type SelectOption,
} from '@/shared/ui'
import { useApplications } from '@/features/applications/queries'
import { useSession } from '@/features/auth/useSession'
import { useVacancies } from '@/features/vacancies/queries'
import { can } from '@/app/permissions'
import { applicationStatusLabel, applicationStatusTone, workFormatLabel } from '@/shared/utils/format'

const route = useRoute()
const { person } = useSession()

const statusFilter = ref<ApplicationStatus | ''>('')
const vacancyId = ref(typeof route.query.vacancyId === 'string' ? route.query.vacancyId : '')
const candidateId = ref('')
const page = ref(0)

const isCandidate = computed(() => can.isCandidate(person.value))
const isStaff = computed(() => can.isStaff(person.value))

const vacanciesQuery = useVacancies({ size: 100 })
const vacancyOptions = computed<SelectOption[]>(() =>
  (vacanciesQuery.data.value?.content ?? []).map((v) => ({ value: v.id, label: `${v.title} (${v.companyName})` })),
)

const filter = computed<ApplicationFilter>(() => ({
  page: page.value,
  size: 15,
  status: statusFilter.value || undefined,
  vacancyId: isStaff.value && vacancyId.value ? vacancyId.value : undefined,
  candidateId: isStaff.value && candidateId.value.trim() ? candidateId.value.trim() : undefined,
}))

const applicationsQuery = useApplications(filter)

const applications = computed(() => applicationsQuery.data.value?.content ?? [])
const totalElements = computed(() => applicationsQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => applicationsQuery.data.value?.totalPages ?? 0)
const loading = computed(() => applicationsQuery.isPending.value)
const errorMessage = computed(() => {
  const err = applicationsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить отклики'
})

const statusTabs: { value: ApplicationStatus | ''; label: string }[] = [
  { value: '', label: 'Все' },
  { value: 'NEW', label: applicationStatusLabel.NEW },
  { value: 'REVIEW', label: applicationStatusLabel.REVIEW },
  { value: 'CONTEST', label: applicationStatusLabel.CONTEST },
  { value: 'INTERVIEW', label: applicationStatusLabel.INTERVIEW },
  { value: 'OFFER', label: applicationStatusLabel.OFFER },
  { value: 'REJECTED', label: applicationStatusLabel.REJECTED },
]

function selectStatus(status: ApplicationStatus | '') {
  statusFilter.value = status
  page.value = 0
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>{{ isCandidate ? 'Мои отклики' : 'Отклики кандидатов' }}</h1>
      <BaseButton v-if="isCandidate" variant="primary" :to="{ name: 'vacancies' }">Найти вакансию</BaseButton>
    </div>

    <div class="status-tabs">
      <SkillTag
        v-for="tab in statusTabs"
        :key="tab.value || 'ALL'"
        :label="tab.label"
        :active="statusFilter === tab.value"
        clickable
        @click="selectStatus(tab.value)"
      />
    </div>

    <BaseCard v-if="isStaff" padding="sm" class="staff-filters">
      <div class="staff-filters__grid">
        <BaseSelect
          v-model="vacancyId"
          label="Вакансия"
          placeholder="Все вакансии"
          :options="vacancyOptions"
          @update:model-value="page = 0"
        />
        <BaseInput
          v-model="candidateId"
          label="ID кандидата"
          placeholder="UUID кандидата"
          mono
          @update:model-value="page = 0"
        />
      </div>
    </BaseCard>

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка откликов…" />
    <EmptyState
      v-else-if="!applications.length"
      title="Откликов пока нет"
      :description="isCandidate ? 'Откликнитесь на интересующую вакансию в каталоге.' : 'Заявок по выбранным фильтрам нет.'"
    >
      <template v-if="isCandidate" #actions>
        <BaseButton variant="primary" :to="{ name: 'vacancies' }">Перейти к вакансиям</BaseButton>
      </template>
    </EmptyState>

    <div v-else class="stack">
      <BaseCard v-for="app in applications" :key="app.id" tag="article" interactive class="app-card">
        <div class="app-card__top">
          <div>
            <RouterLink
              class="app-card__title"
              :to="{ name: 'application-detail', params: { applicationId: app.id } }"
            >
              Отклик #{{ app.id.slice(0, 8) }}
            </RouterLink>
            <div class="muted">
              Резюме: {{ app.resume.filename }}
              <template v-if="app.form.workFormat"> · {{ workFormatLabel[app.form.workFormat] }}</template>
              <template v-if="app.form.university"> · {{ app.form.university }}</template>
            </div>
          </div>
          <StatusBadge :tone="applicationStatusTone[app.status]" :label="applicationStatusLabel[app.status]" />
        </div>

        <div v-if="app.contestResults.length" class="row contest-summary">
          <span v-for="result in app.contestResults" :key="result.contestId" class="muted">
            {{ result.contestName }}: {{ result.tasksSolved }}/{{ result.totalTasks }} задач (балл {{ result.score.toFixed(1) }})
          </span>
        </div>

        <div class="row">
          <BaseButton size="sm" variant="primary" :to="{ name: 'application-detail', params: { applicationId: app.id } }">
            Открыть
          </BaseButton>
          <BaseButton size="sm" variant="secondary" :to="{ name: 'vacancy-detail', params: { vacancyId: app.vacancyId } }">
            Вакансия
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
.status-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-s);
  margin-bottom: var(--space-m);
}

.staff-filters {
  margin-bottom: var(--space-l);
}

.staff-filters__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.app-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.app-card__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.app-card__title {
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--color-primary);
}

.contest-summary {
  padding-top: var(--space-xs);
}

@media (max-width: 640px) {
  .staff-filters__grid {
    grid-template-columns: 1fr;
  }
}
</style>
