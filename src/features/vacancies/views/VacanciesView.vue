<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { SortDirection, VacancyStatus } from '@/shared/api/types'
import type { VacancyFilter } from '@/features/vacancies/api'
import {
  AppIcon,
  BaseButton,
  BaseCard,
  BaseInput,
  BaseSelect,
  EmptyState,
  PageHeader,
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
const PAGE_SIZE = 12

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
    size: PAGE_SIZE,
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
const errorMessage = computed(() => {
  const err = vacanciesQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить вакансии'
})

const skills = computed(() => skillsQuery.data.value ?? [])
const selectedSkills = computed(() => skills.value.filter((skill) => selectedSkillIds.value.includes(skill.id)))
const companyName = computed(() => companyOptions.value.find((c) => c.value === companyId.value)?.label ?? '')
const isCandidate = computed(() => person.value?.role === 'CANDIDATE')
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
    <div class="work">
      <div class="work__main">
        <PageHeader
          title="Вакансии"
          :subtitle="isCandidate ? 'Отклик занимает пару минут: анкета и резюме подставятся из профиля.' : undefined"
        >
          <template v-if="person?.role === 'TEAM_LEAD'" #actions>
            <BaseButton variant="primary" icon="plus" :to="{ name: 'vacancy-create' }">Создать вакансию</BaseButton>
          </template>
        </PageHeader>

        <div>
          <form class="toolbar" role="search" @submit.prevent="applySearch">
            <BaseInput
              v-model="searchDraft"
              class="toolbar__search"
              type="search"
              icon="search"
              aria-label="Поиск вакансий"
              placeholder="Должность, технология или ключевое слово"
            />
            <BaseSelect
              v-model="sortOption"
              class="toolbar__sort"
              icon="sort"
              aria-label="Сортировка"
              :options="sortOptions"
              @update:model-value="page = 0"
            />
          </form>

          <div class="toolbar toolbar--chips">
            <div class="chips">
              <span class="muted toolbar__count">
                <template v-if="loading">Загрузка…</template>
                <template v-else>Найдено {{ totalElements }}</template>
              </span>
              <SkillTag
                v-for="skill in selectedSkills"
                :key="skill.id"
                :label="skill.name"
                active
                removable
                @remove="toggleSkill(skill.id)"
              />
              <SkillTag v-if="debouncedCity.trim()" :label="debouncedCity.trim()" active removable @remove="city = ''; flushCity()" />
              <SkillTag v-if="companyName" :label="companyName" active removable @remove="companyId = ''; page = 0" />
            </div>
            <BaseButton v-if="hasActiveFilters" size="sm" variant="tertiary" @click="resetFilters">Сбросить всё</BaseButton>
          </div>
        </div>

        <EmptyState v-if="errorMessage" tone="danger" title="Не удалось загрузить вакансии" :description="errorMessage" />
        <div v-else-if="loading" class="vacancy-list" aria-busy="true">
          <BaseCard v-for="n in 3" :key="n" class="vacancy-skeleton">
            <span class="skeleton" style="width: 40%; height: 18px" />
            <span class="skeleton" style="width: 25%" />
            <span class="skeleton" style="width: 55%" />
          </BaseCard>
        </div>
        <EmptyState
          v-else-if="!vacancies.length"
          title="Ничего не нашлось"
          description="Попробуйте убрать часть фильтров или поискать по другой технологии."
        >
          <template v-if="hasActiveFilters" #actions>
            <BaseButton variant="secondary" @click="resetFilters">Сбросить фильтры</BaseButton>
          </template>
        </EmptyState>

        <template v-else>
          <div class="vacancy-list">
            <BaseCard v-for="vacancy in vacancies" :key="vacancy.id" tag="article" interactive class="vacancy">
              <div class="vacancy__main">
                <h2 class="vacancy__title">
                  <RouterLink :to="{ name: 'vacancy-detail', params: { vacancyId: vacancy.id } }">
                    {{ vacancy.title }}
                  </RouterLink>
                </h2>
                <div class="vacancy__org">{{ vacancy.companyName }}</div>
                <div class="vacancy__meta">
                  <span v-if="vacancy.city"><AppIcon name="pin" :size="16" />{{ vacancy.city }}</span>
                  <span><AppIcon name="clock" :size="16" />опубликована {{ formatDate(vacancy.createdAt) }}</span>
                  <StatusBadge
                    v-if="isStaff || vacancy.status !== 'OPEN'"
                    :tone="vacancyStatusTone[vacancy.status]"
                    :label="vacancyStatusLabel[vacancy.status]"
                  />
                </div>
              </div>
              <div class="vacancy__aside">
                <span class="vacancy__salary">{{ formatSalary(vacancy.salary) }}</span>
                <BaseButton
                  v-if="isCandidate && vacancy.status === 'OPEN'"
                  variant="secondary"
                  :to="{ name: 'vacancy-apply', params: { vacancyId: vacancy.id } }"
                >
                  Откликнуться
                </BaseButton>
                <BaseButton
                  v-else
                  variant="tertiary"
                  icon-right="arrowRight"
                  :to="{ name: 'vacancy-detail', params: { vacancyId: vacancy.id } }"
                >
                  Подробнее
                </BaseButton>
              </div>
            </BaseCard>
          </div>

          <PaginationBar
            :page="page"
            :total-pages="totalPages"
            :total-elements="totalElements"
            :page-size="PAGE_SIZE"
            noun="вакансий"
            @update:page="page = $event"
          />
        </template>
      </div>

      <aside class="work__side">
        <BaseCard title="Фильтры" padding="none">
          <template v-if="hasActiveFilters" #actions>
            <BaseButton size="sm" variant="tertiary" @click="resetFilters">Сбросить</BaseButton>
          </template>
          <div class="filter-group">
            <BaseInput v-model="city" label="Город" icon="pin" placeholder="Например, Санкт-Петербург" />
          </div>
          <div class="filter-group">
            <BaseInput
              v-model="minSalary"
              label="Зарплата от, ₽"
              type="number"
              min="0"
              step="10000"
              placeholder="100 000"
            />
          </div>
          <div class="filter-group">
            <BaseSelect
              v-model="companyId"
              label="Компания"
              icon="building"
              placeholder="Все компании"
              :options="companyOptions"
              @update:model-value="page = 0"
            />
          </div>
          <div v-if="isStaff" class="filter-group">
            <BaseSelect
              v-model="status"
              label="Статус вакансии"
              placeholder="Любой статус"
              :options="statusOptions"
              @update:model-value="page = 0"
            />
          </div>
          <div v-if="skills.length" class="filter-group">
            <span class="t-label">Стек</span>
            <div class="chips">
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
      </aside>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.toolbar__search {
  flex: 1;
}

.toolbar__sort {
  width: 260px;
}

.toolbar--chips {
  justify-content: space-between;
  margin-top: var(--space-m);
  min-height: 28px;
}

.toolbar__count {
  margin-right: var(--space-xs);
}

.vacancy-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.vacancy-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.vacancy {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-l);
}

.vacancy__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  min-width: 0;
}

.vacancy__title {
  font: var(--font-weight-semibold) var(--font-size-xl) / var(--line-height-xl) var(--font-display);
}

.vacancy__title a {
  color: var(--color-text);
}

.vacancy__title a:hover {
  color: var(--color-primary-text);
}

.vacancy__org {
  color: var(--color-text-secondary);
}

.vacancy__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-s) var(--space-m);
  margin-top: var(--space-xs);
  font-size: var(--font-size-s);
  color: var(--color-text-secondary);
}

.vacancy__meta > span:not([class]) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.vacancy__meta :deep(svg) {
  color: var(--color-icon);
}

.vacancy__aside {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-sm);
}

.vacancy__salary {
  font: var(--font-weight-semibold) var(--font-size-l) / var(--line-height-l) var(--font-display);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: var(--space-m) var(--space-ml);
}

.filter-group + .filter-group {
  border-top: 1px solid var(--color-border);
}

@media (max-width: 720px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar__sort {
    width: auto;
  }

  .vacancy {
    grid-template-columns: 1fr;
  }

  .vacancy__aside {
    align-items: flex-start;
  }
}
</style>
