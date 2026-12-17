<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { SortDirection, VacancyStatus } from '@/shared/api/types'
import type { VacancyFilter } from '@/features/vacancies/api'
import type { VacancyListItem } from '@/features/vacancies/types'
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
import {
  formatDate,
  formatExperience,
  formatSalary,
  pluralYears,
  vacancyStatusLabel,
  vacancyStatusTone,
} from '@/shared/utils/format'

const PAGE_SIZE = 12
const NUMBER_OF_FILTER_SKILLS_BEFORE_COLLAPSED = 12
const NUMBER_OF_CARD_SKILLS_BEFORE_COLLAPSED = 6

const { person } = useSession()

const searchDraft = ref('')
const city = ref('')
const minSalary = ref<string | number>('')
const companyId = ref('')
const status = ref<VacancyStatus | ''>('')
const experience = ref<string | number>('')
const selectedSkillIds = ref<string[]>([])
const skillSearch = ref('')
const showAllSkills = ref(false)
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
const { value: debouncedExperience, flush: flushExperience } = useDebouncedRef(experience, 350, () => {
  page.value = 0
})

const isStaff = computed(() => can.isStaff(person.value))
const isCandidate = computed(() => person.value?.role === 'CANDIDATE')

const appliedMinSalary = computed(() => {
  if (debouncedMinSalary.value === '') return null
  const value = Number(debouncedMinSalary.value)
  return Number.isNaN(value) || value < 0 ? null : value
})

const appliedExperience = computed(() => {
  if (debouncedExperience.value === '') return null
  const value = Number(debouncedExperience.value)
  return Number.isInteger(value) && value >= 0 && value <= 50 ? value : null
})

const filter = computed<VacancyFilter>(() => {
  const [sort, order] = sortOption.value.split(':') as [string, SortDirection]
  return {
    page: page.value,
    size: PAGE_SIZE,
    sort,
    order,
    search: search.value.trim() || undefined,
    city: debouncedCity.value.trim() || undefined,
    minSalary: appliedMinSalary.value ?? undefined,
    experience: appliedExperience.value ?? undefined,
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
const skillNames = computed(() => new Map(skills.value.map((skill) => [skill.id, skill.name])))
const selectedSkills = computed(() => skills.value.filter((skill) => selectedSkillIds.value.includes(skill.id)))

const visibleSkills = computed(() => {
  const query = skillSearch.value.trim().toLowerCase()
  if (query) return skills.value.filter((skill) => skill.name.toLowerCase().includes(query))
  const rest = skills.value.filter((skill) => !selectedSkillIds.value.includes(skill.id))
  const ordered = [...selectedSkills.value, ...rest]
  return showAllSkills.value ? ordered : ordered.slice(0, Math.max(NUMBER_OF_FILTER_SKILLS_BEFORE_COLLAPSED, selectedSkills.value.length))
})
const canExpandSkills = computed(() => !skillSearch.value.trim() && skills.value.length > NUMBER_OF_FILTER_SKILLS_BEFORE_COLLAPSED)

const companyOptions = computed<SelectOption[]>(() =>
  (companiesQuery.data.value?.content ?? []).map((company) => ({
    value: company.id,
    label: company.name,
  })),
)
const companyName = computed(() => companyOptions.value.find((c) => c.value === companyId.value)?.label ?? '')

const experienceChip = computed(() => {
  const years = appliedExperience.value
  if (years === null) return ''
  return years === 0 ? 'Без опыта' : `Опыт ${years} ${pluralYears(years)}`
})

const statusOptions: SelectOption[] = [
  { value: 'OPEN', label: vacancyStatusLabel.OPEN },
  { value: 'DRAFT', label: vacancyStatusLabel.DRAFT },
  { value: 'CLOSED', label: vacancyStatusLabel.CLOSED },
  { value: 'ARCHIVE', label: vacancyStatusLabel.ARCHIVE },
]

const sortOptions: SelectOption[] = [
  { value: 'createdAt:desc', label: 'Сначала новые' },
  { value: 'createdAt:asc', label: 'Сначала старые' },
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
    experience.value !== '' ||
    selectedSkillIds.value.length > 0,
)

function cardSkills(vacancy: VacancyListItem) {
  const known = vacancy.skillIds.filter((id) => skillNames.value.has(id))
  const matched = known.filter((id) => selectedSkillIds.value.includes(id))
  const rest = known.filter((id) => !selectedSkillIds.value.includes(id))
  const shown = [...matched, ...rest].slice(0, NUMBER_OF_CARD_SKILLS_BEFORE_COLLAPSED)
  return {
    items: shown.map((id) => ({ id, name: skillNames.value.get(id) ?? '', matched: matched.includes(id) })),
    hidden: known.length - shown.length,
  }
}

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

function clearCity() {
  city.value = ''
  flushCity()
}

function clearMinSalary() {
  minSalary.value = ''
  flushMinSalary()
}

function clearExperience() {
  experience.value = ''
  flushExperience()
}

function resetFilters() {
  searchDraft.value = ''
  city.value = ''
  minSalary.value = ''
  companyId.value = ''
  status.value = ''
  experience.value = ''
  selectedSkillIds.value = []
  skillSearch.value = ''
  sortOption.value = 'createdAt:desc'
  flushSearch()
  flushCity()
  flushMinSalary()
  flushExperience()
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
              placeholder="Должность или ключевое слово"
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
              <span class="muted toolbar__count" aria-live="polite">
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
              <SkillTag v-if="experienceChip" :label="experienceChip" active removable @remove="clearExperience" />
              <SkillTag
                v-if="appliedMinSalary !== null"
                :label="formatSalary(appliedMinSalary)"
                active
                removable
                @remove="clearMinSalary"
              />
              <SkillTag v-if="debouncedCity.trim()" :label="debouncedCity.trim()" active removable @remove="clearCity" />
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
            <span class="skeleton" style="width: 70%" />
            <span class="skeleton" style="width: 55%" />
          </BaseCard>
        </div>
        <EmptyState
          v-else-if="!vacancies.length"
          title="Ничего не нашлось"
          description="Попробуйте убрать часть навыков или снизить зарплату в фильтрах."
        >
          <template v-if="hasActiveFilters" #actions>
            <BaseButton variant="secondary" @click="resetFilters">Сбросить фильтры</BaseButton>
          </template>
        </EmptyState>

        <template v-else>
          <div class="vacancy-list">
            <BaseCard v-for="vacancy in vacancies" :key="vacancy.id" tag="article" interactive class="vacancy">
              <div class="vacancy__head">
                <div class="vacancy__heading">
                  <h2 class="vacancy__title">
                    <RouterLink :to="{ name: 'vacancy-detail', params: { vacancyId: vacancy.id } }">
                      {{ vacancy.title }}
                    </RouterLink>
                  </h2>
                  <div class="vacancy__org">{{ vacancy.companyName }}</div>
                </div>
                <span
                  class="vacancy__salary"
                  :class="{ 'vacancy__salary--none': vacancy.salaryFrom === null && vacancy.salaryTo === null }"
                >
                  {{ formatSalary(vacancy.salaryFrom, vacancy.salaryTo) }}
                </span>
              </div>

              <p v-if="vacancy.summary" class="vacancy__summary">{{ vacancy.summary }}</p>

              <div class="vacancy__meta">
                <span v-if="formatExperience(vacancy.experienceFrom, vacancy.experienceTo)">
                  <AppIcon name="briefcase" :size="16" />{{ formatExperience(vacancy.experienceFrom, vacancy.experienceTo) }}
                </span>
                <span v-if="vacancy.city"><AppIcon name="pin" :size="16" />{{ vacancy.city }}</span>
                <span><AppIcon name="clock" :size="16" />{{ formatDate(vacancy.createdAt) }}</span>
                <StatusBadge
                  v-if="isStaff || vacancy.status !== 'OPEN'"
                  :tone="vacancyStatusTone[vacancy.status]"
                  :label="vacancyStatusLabel[vacancy.status]"
                />
              </div>

              <div class="vacancy__foot">
                <ul v-if="cardSkills(vacancy).items.length" class="vacancy__skills" aria-label="Навыки">
                  <li v-for="skill in cardSkills(vacancy).items" :key="skill.id">
                    <SkillTag :label="skill.name" :active="skill.matched" />
                  </li>
                  <li v-if="cardSkills(vacancy).hidden" class="vacancy__more">+{{ cardSkills(vacancy).hidden }}</li>
                </ul>
                <span v-else />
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

      <aside class="work__side" aria-label="Фильтры вакансий">
        <BaseCard title="Фильтры" padding="none">
          <template v-if="hasActiveFilters" #actions>
            <BaseButton size="sm" variant="tertiary" @click="resetFilters">Сбросить</BaseButton>
          </template>

          <div class="filter-group">
            <div class="filter-group__head">
              <span id="skills-filter-label" class="t-label">Навыки</span>
              <span v-if="selectedSkillIds.length > 1" class="filter-group__note">все выбранные</span>
            </div>
            <BaseInput
              v-model="skillSearch"
              size="sm"
              icon="search"
              aria-label="Найти навык"
              placeholder="Найти навык"
            />
            <div v-if="visibleSkills.length" class="chips" role="group" aria-labelledby="skills-filter-label">
              <SkillTag
                v-for="skill in visibleSkills"
                :key="skill.id"
                :label="skill.name"
                :active="selectedSkillIds.includes(skill.id)"
                clickable
                @click="toggleSkill(skill.id)"
              />
            </div>
            <p v-else-if="skillSearch.trim()" class="filter-group__note">Такого навыка нет в справочнике</p>
            <p v-else-if="skillsQuery.isPending.value" class="filter-group__note">Загрузка навыков…</p>
            <button
              v-if="canExpandSkills"
              type="button"
              class="filter-group__toggle"
              :aria-expanded="showAllSkills"
              @click="showAllSkills = !showAllSkills"
            >
              {{ showAllSkills ? 'Свернуть' : `Показать все (${skills.length})` }}
              <AppIcon :name="showAllSkills ? 'chevronUp' : 'chevronDown'" :size="16" />
            </button>
          </div>

          <div class="filter-group">
            <BaseInput
              v-model="experience"
              label="Ваш опыт, лет"
              icon="briefcase"
              type="number"
              min="0"
              max="50"
              step="1"
              placeholder="Например, 2"
            />
          </div>

          <div class="filter-group">
            <BaseInput
              v-model="minSalary"
              label="Зарплата от, рубли"
              icon="ruble"
              type="number"
              min="0"
              step="10000"
              placeholder="Например, 100 000"
            />
          </div>
          <div class="filter-group">
            <BaseInput v-model="city" label="Город" icon="pin" placeholder="Например, Санкт-Петербург" />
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
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.vacancy__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-l);
}

.vacancy__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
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

.vacancy__salary {
  flex: none;
  font: var(--font-weight-semibold) var(--font-size-l) / var(--line-height-l) var(--font-display);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.vacancy__salary--none {
  font: inherit;
  font-size: var(--font-size-s);
  color: var(--color-text-muted);
}

.vacancy__summary {
  display: -webkit-box;
  max-width: 72ch;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  color: var(--color-text);
}

.vacancy__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-s) var(--space-m);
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

.vacancy__foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-m);
  margin-top: var(--space-xs);
}

.vacancy__skills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.vacancy__more {
  font-size: var(--font-size-s);
  color: var(--color-text-muted);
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

.filter-group__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-s);
}

.filter-group__note {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-muted);
}

.filter-group__toggle {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 4px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: var(--font-size-s);
  color: var(--color-primary-text);
  cursor: pointer;
}

.filter-group__toggle:hover {
  text-decoration: underline;
}

@media (max-width: 720px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar__sort {
    width: auto;
  }

  .vacancy__head {
    flex-direction: column;
    gap: var(--space-xs);
  }

  .vacancy__foot {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
