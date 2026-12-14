<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { SortDirection, VacancyStatus } from '@/shared/api/types'
import type { VacancyFilter } from '@/features/vacancies/api'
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
import { useCompanies, useSkills } from '@/features/catalogs/queries'
import { useDebouncedRef } from '@/shared/composables/useDebouncedRef'
import { useSession } from '@/features/auth/useSession'
import { useVacancies } from '@/features/vacancies/queries'
import { can } from '@/app/permissions'
import { formatDate, formatSalary, vacancyStatusLabel, vacancyStatusTone } from '@/shared/utils/format'

const { person } = useSession()

const searchDraft = ref('')
const city = ref('')
const minSalary = ref<string | number>('')
const companyId = ref('')
const status = ref<VacancyStatus | ''>('')
const selectedSkillIds = ref<string[]>([])
const sortOption = ref('createdAt:desc')
const page = ref(0)

const { value: search, flush: flushSearch } = useDebouncedRef(searchDraft, 350, () => {
  page.value = 0
})
const { value: debouncedCity, flush: flushCity } = useDebouncedRef(city, 350, () => {
  page.value = 0
})
const { value: debouncedMinSalary, flush: flushMinSalary } = useDebouncedRef(minSalary, 350, () => {
  page.value = 0
})

const isStaff = computed(() => can.isStaff(person.value))

const filter = computed<VacancyFilter>(() => {
  const [sort, order] = sortOption.value.split(':') as [string, SortDirection]
  const parsedSalary = debouncedMinSalary.value !== '' ? Number(debouncedMinSalary.value) : null
  return {
    page: page.value,
    size: 12,
    sort,
    order,
    search: search.value.trim() || undefined,
    city: debouncedCity.value.trim() || undefined,
    minSalary: parsedSalary !== null && !Number.isNaN(parsedSalary) && parsedSalary >= 0 ? parsedSalary : undefined,
    companyId: companyId.value || undefined,
    status: isStaff.value && status.value ? status.value : undefined,
    skillIds: selectedSkillIds.value.length ? selectedSkillIds.value : undefined,
  }
})

const vacanciesQuery = useVacancies(filter)
const skillsQuery = useSkills()
const companiesQuery = useCompanies({ size: 100, sort: 'name', order: 'asc' })

const vacancies = computed(() => vacanciesQuery.data.value?.content ?? [])
const totalElements = computed(() => vacanciesQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => vacanciesQuery.data.value?.totalPages ?? 0)
const loading = computed(() => vacanciesQuery.isPending.value)
const fetching = computed(() => vacanciesQuery.isFetching.value)
const errorMessage = computed(() => {
  const err = vacanciesQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить вакансии'
})

const skills = computed(() => skillsQuery.data.value ?? [])
const companyOptions = computed<SelectOption[]>(() =>
  (companiesQuery.data.value?.content ?? []).map((company) => ({
    value: company.id,
    label: company.name,
  })),
)

const statusOptions: SelectOption[] = [
  { value: 'OPEN', label: vacancyStatusLabel.OPEN },
  { value: 'DRAFT', label: vacancyStatusLabel.DRAFT },
  { value: 'CLOSED', label: vacancyStatusLabel.CLOSED },
  { value: 'ARCHIVE', label: vacancyStatusLabel.ARCHIVE },
]

const sortOptions: SelectOption[] = [
  { value: 'createdAt:desc', label: 'Сначала новые' },
  { value: 'salary:desc', label: 'По убыванию зарплаты' },
  { value: 'salary:asc', label: 'По возрастанию зарплаты' },
]

const hasActiveFilters = computed(
  () =>
    Boolean(search.value.trim()) ||
    Boolean(city.value.trim()) ||
    minSalary.value !== '' ||
    Boolean(companyId.value) ||
    Boolean(status.value) ||
    selectedSkillIds.value.length > 0,
)

function applySearch() {
  flushSearch()
}

function toggleSkill(skillId: string) {
  page.value = 0
  if (selectedSkillIds.value.includes(skillId)) {
    selectedSkillIds.value = selectedSkillIds.value.filter((id) => id !== skillId)
  } else {
    selectedSkillIds.value = [...selectedSkillIds.value, skillId]
  }
}

function resetFilters() {
  searchDraft.value = ''
  city.value = ''
  minSalary.value = ''
  companyId.value = ''
  status.value = ''
  selectedSkillIds.value = []
  sortOption.value = 'createdAt:desc'
  flushSearch()
  flushCity()
  flushMinSalary()
  page.value = 0
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Вакансии</h1>
      <BaseButton v-if="person?.role === 'TEAM_LEAD'" variant="primary" :to="{ name: 'vacancy-create' }">
        Создать вакансию
      </BaseButton>
    </div>

    <form class="search-bar" @submit.prevent="applySearch">
      <BaseInput
        v-model="searchDraft"
        class="search-bar__input"
        type="search"
        placeholder="Должность, технологии или ключевые слова"
      />
      <BaseButton variant="primary" type="submit" :loading="fetching && !loading">Найти</BaseButton>
    </form>

    <div class="page-sidebar">
      <BaseCard tag="aside" padding="sm" class="filters stack">
        <div class="row">
          <h3>Фильтры</h3>
          <span class="spacer" />
          <BaseButton v-if="hasActiveFilters" size="sm" variant="ghost" @click="resetFilters">Сбросить</BaseButton>
        </div>

        <BaseInput v-model="city" label="Город" placeholder="Санкт-Петербург" />

        <BaseInput
          v-model="minSalary"
          label="Зарплата от, ₽"
          type="number"
          min="0"
          step="10000"
          placeholder="100000"
        />

        <BaseSelect
          v-model="companyId"
          label="Компания"
          placeholder="Все компании"
          :options="companyOptions"
          @update:model-value="page = 0"
        />

        <BaseSelect
          v-if="isStaff"
          v-model="status"
          label="Статус вакансии"
          placeholder="Любой статус"
          :options="statusOptions"
          @update:model-value="page = 0"
        />

        <div v-if="skills.length" class="stack-sm">
          <span class="filters__label">Навыки</span>
          <div class="skills-wrap">
            <SkillTag
              v-for="skill in skills"
              :key="skill.id"
              :label="skill.name"
              :active="selectedSkillIds.includes(skill.id)"
              clickable
              @click="toggleSkill(skill.id)"
            />
          </div>
        </div>
      </BaseCard>

      <section class="results">
        <div class="results__toolbar">
          <span class="secondary">
            <template v-if="!loading">Найдено вакансий: <strong>{{ totalElements }}</strong></template>
            <template v-else>Загрузка вакансий…</template>
          </span>
          <BaseSelect
            v-model="sortOption"
            class="results__sort"
            :options="sortOptions"
            @update:model-value="page = 0"
          />
        </div>

        <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
        <EmptyState v-else-if="loading" title="Ищем подходящие вакансии…" />
        <EmptyState
          v-else-if="!vacancies.length"
          title="Вакансии не найдены"
          description="Попробуйте изменить параметры поиска или сбросить фильтры."
        >
          <template v-if="hasActiveFilters" #actions>
            <BaseButton variant="secondary" @click="resetFilters">Сбросить фильтры</BaseButton>
          </template>
        </EmptyState>

        <div v-else class="stack">
          <BaseCard v-for="vacancy in vacancies" :key="vacancy.id" tag="article" interactive class="vacancy-card">
            <div class="vacancy-card__top">
              <RouterLink class="vacancy-card__title" :to="{ name: 'vacancy-detail', params: { vacancyId: vacancy.id } }">
                {{ vacancy.title }}
              </RouterLink>
              <StatusBadge
                v-if="isStaff || vacancy.status !== 'OPEN'"
                :tone="vacancyStatusTone[vacancy.status]"
                :label="vacancyStatusLabel[vacancy.status]"
              />
            </div>

            <div class="vacancy-card__salary">{{ formatSalary(vacancy.salary) }}</div>

            <div class="vacancy-card__meta">
              <span class="vacancy-card__company">{{ vacancy.companyName }}</span>
              <span v-if="vacancy.city" class="muted">· {{ vacancy.city }}</span>
              <span class="muted">· {{ formatDate(vacancy.createdAt) }}</span>
            </div>

            <div class="row vacancy-card__actions">
              <BaseButton
                v-if="person?.role === 'CANDIDATE' && vacancy.status === 'OPEN'"
                size="sm"
                variant="primary"
                :to="{ name: 'vacancy-apply', params: { vacancyId: vacancy.id } }"
              >
                Откликнуться
              </BaseButton>
              <BaseButton
                size="sm"
                :variant="person?.role === 'CANDIDATE' && vacancy.status === 'OPEN' ? 'secondary' : 'primary'"
                :to="{ name: 'vacancy-detail', params: { vacancyId: vacancy.id } }"
              >
                Подробнее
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
      </section>
    </div>
  </div>
</template>

<style scoped>
.search-bar__input {
  flex: 1;
}

.filters__label {
  font-size: var(--font-size-s);
  font-weight: 500;
  color: var(--color-text);
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.results__toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  margin-bottom: var(--space-m);
}

.results__sort {
  min-width: 220px;
}

.vacancy-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.vacancy-card__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
}

.vacancy-card__title {
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--color-primary);
  line-height: 1.3;
}

.vacancy-card__salary {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text);
}

.vacancy-card__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: var(--font-size-s);
}

.vacancy-card__company {
  font-weight: 500;
  color: var(--color-text);
}

.vacancy-card__actions {
  margin-top: var(--space-xs);
}
</style>
