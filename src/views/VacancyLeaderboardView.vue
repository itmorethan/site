<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { ApplicationStatus, LeaderboardEntry } from '@/api/types'
import type { LeaderboardFilter } from '@/api/vacancies'
import BannerList from '@/components/BannerList.vue'
import LeaderboardCandidateModal from '@/components/LeaderboardCandidateModal.vue'
import ScheduleInterviewModal from '@/components/ScheduleInterviewModal.vue'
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
} from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { useSkills } from '@/composables/useCatalogs'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { useSession } from '@/composables/useSession'
import { useVacancy, useVacancyLeaderboard } from '@/composables/useVacancies'
import { applicationStatusLabel, applicationStatusTone } from '@/utils/format'

const { vacancyId } = defineProps<{ vacancyId: string }>()

const backTo = computed(() => ({ name: 'vacancy-detail', params: { vacancyId } }))

const { person } = useSession()
const { banners, show, dismiss } = useBanners()
const canSchedule = computed(() => ['TEAM_LEAD', 'ADMIN'].includes(person.value?.role ?? ''))
const scheduleAppId = ref<string | null>(null)
const scheduleModalOpen = computed({
  get: () => scheduleAppId.value !== null,
  set: (value: boolean) => {
    if (!value) scheduleAppId.value = null
  },
})

const selectedEntry = ref<LeaderboardEntry | null>(null)
const candidateModalOpen = computed({
  get: () => selectedEntry.value !== null,
  set: (value: boolean) => {
    if (!value) selectedEntry.value = null
  },
})

function openScheduleFromModal(applicationId: string) {
  selectedEntry.value = null
  scheduleAppId.value = applicationId
}

const WEIGHT_FIELDS = [
  { key: 'motivationWeight', label: 'Мотивация' },
  { key: 'softSkillsWeight', label: 'Soft skills' },
  { key: 'petProjectsWeight', label: 'Pet-проекты' },
  { key: 'jobExpWeight', label: 'Опыт работы' },
  { key: 'hardSkillsWeight', label: 'Hard skills' },
  { key: 'workFormatWeight', label: 'Формат работы' },
  { key: 'contestScoreWeight', label: 'Контест' },
  { key: 'aiScoreWeight', label: 'AI-оценка' },
] as const

const weights = reactive({
  motivationWeight: 1,
  softSkillsWeight: 1,
  petProjectsWeight: 1,
  jobExpWeight: 1,
  hardSkillsWeight: 1,
  workFormatWeight: 1,
  contestScoreWeight: 1,
  aiScoreWeight: 1,
})

const minScore = ref<string | number>('')
const status = ref<ApplicationStatus | ''>('')
const selectedSkillIds = ref<string[]>([])
const page = ref(0)

const { value: debouncedWeights } = useDebouncedRef(() => ({ ...weights }), 350, () => {
  page.value = 0
})
const { value: debouncedMinScore } = useDebouncedRef(minScore, 350, () => {
  page.value = 0
})

const filter = computed<LeaderboardFilter>(() => ({
  page: page.value,
  size: 20,
  ...debouncedWeights.value,
  minScore: debouncedMinScore.value !== '' ? Number(debouncedMinScore.value) : undefined,
  status: status.value || undefined,
  skillIds: selectedSkillIds.value.length ? selectedSkillIds.value : undefined,
}))

const vacancyQuery = useVacancy(() => vacancyId)
const leaderboardQuery = useVacancyLeaderboard(() => vacancyId, filter)
const skillsQuery = useSkills()

const vacancy = computed(() => vacancyQuery.data.value ?? null)
const entries = computed(() => leaderboardQuery.data.value?.content ?? [])
const totalElements = computed(() => leaderboardQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => leaderboardQuery.data.value?.totalPages ?? 0)
const loading = computed(() => leaderboardQuery.isPending.value)
const skills = computed(() => skillsQuery.data.value ?? [])
const errorMessage = computed(() => {
  const err = leaderboardQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить лидерборд'
})

const statusOptions: SelectOption[] = [
  { value: 'NEW', label: applicationStatusLabel.NEW },
  { value: 'REVIEW', label: applicationStatusLabel.REVIEW },
  { value: 'CONTEST', label: applicationStatusLabel.CONTEST },
  { value: 'INTERVIEW', label: applicationStatusLabel.INTERVIEW },
  { value: 'OFFER', label: applicationStatusLabel.OFFER },
  { value: 'REJECTED', label: applicationStatusLabel.REJECTED },
]

function toggleSkill(skillId: string) {
  page.value = 0
  if (selectedSkillIds.value.includes(skillId)) {
    selectedSkillIds.value = selectedSkillIds.value.filter((id) => id !== skillId)
  } else {
    selectedSkillIds.value = [...selectedSkillIds.value, skillId]
  }
}

function resetWeights() {
  for (const field of WEIGHT_FIELDS) {
    weights[field.key] = 1
  }
  minScore.value = ''
  status.value = ''
  selectedSkillIds.value = []
  page.value = 0
}
</script>

<template>
  <div class="page page-wide">
    <div class="back-link">
      <RouterLink :to="backTo">← Вернуться к вакансии</RouterLink>
    </div>

    <div class="page-header">
      <div>
        <h1>Лидерборд кандидатов</h1>
        <p v-if="vacancy" class="muted subtitle">{{ vacancy.title }} · {{ vacancy.company.name }}</p>
      </div>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <div class="page-sidebar">
      <BaseCard tag="aside" padding="sm" class="stack">
        <div class="row">
          <h3>Веса и фильтры</h3>
          <span class="spacer" />
          <BaseButton size="sm" variant="ghost" @click="resetWeights">Сбросить</BaseButton>
        </div>

        <div class="stack-sm">
          <label v-for="field in WEIGHT_FIELDS" :key="field.key" class="weight-row">
            <span class="weight-row__top">
              <span>{{ field.label }}</span>
              <strong>{{ weights[field.key].toFixed(1) }}</strong>
            </span>
            <input
              v-model.number="weights[field.key]"
              type="range"
              min="0"
              max="5"
              step="0.1"
              class="weight-range"
              @input="page = 0"
            />
          </label>
        </div>

        <BaseInput
          v-model="minScore"
          label="Минимальный балл"
          type="number"
          min="0"
          step="1"
          placeholder="0"
          @update:model-value="page = 0"
        />

        <BaseSelect
          v-model="status"
          label="Статус заявки"
          placeholder="Любой статус"
          :options="statusOptions"
          @update:model-value="page = 0"
        />

        <div v-if="skills.length" class="stack-sm">
          <span class="field-label">Навыки</span>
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

      <section>
        <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
        <EmptyState v-else-if="loading" title="Рассчитываем рейтинг кандидатов…" />
        <EmptyState
          v-else-if="!entries.length"
          title="Кандидатов в рейтинге нет"
          description="Попробуйте ослабить фильтры или дождитесь новых откликов и оценок."
        />

        <template v-else>
          <BaseCard padding="none" class="table-card">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Кандидат</th>
                  <th>Статус</th>
                  <th>Итоговый балл</th>
                  <th>HR-метрики</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(entry, idx) in entries" :key="entry.applicationId">
                  <td><strong>{{ page * 20 + idx + 1 }}</strong></td>
                  <td>
                    <button type="button" class="candidate-link" @click="selectedEntry = entry">
                      {{ entry.candidate.name }}
                    </button>
                  </td>
                  <td>
                    <StatusBadge
                      :tone="applicationStatusTone[entry.status]"
                      :label="applicationStatusLabel[entry.status]"
                    />
                  </td>
                  <td>
                    <StatusBadge tone="info" :label="entry.score.toFixed(2)" />
                  </td>
                  <td class="muted">
                    <template v-if="entry.scoreMetrics">
                      Мот: {{ entry.scoreMetrics.motivation }} · Soft: {{ entry.scoreMetrics.softSkills }} · Pet:
                      {{ entry.scoreMetrics.petProjects }} · Опыт: {{ entry.scoreMetrics.jobExp }} · Hard:
                      {{ entry.scoreMetrics.hardSkills }} · Форм: {{ entry.scoreMetrics.workFormat }}
                    </template>
                    <template v-else>Нет HR-оценок</template>
                  </td>
                  <td>
                    <div class="row actions">
                      <BaseButton
                        size="sm"
                        variant="primary"
                        :to="{ name: 'application-detail', params: { applicationId: entry.applicationId } }"
                      >
                        Отклик
                      </BaseButton>
                      <BaseButton
                        v-if="canSchedule"
                        size="sm"
                        variant="secondary"
                        @click="scheduleAppId = entry.applicationId"
                      >
                        Интервью
                      </BaseButton>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </BaseCard>

          <PaginationBar
            :page="page"
            :total-pages="totalPages"
            :total-elements="totalElements"
            @update:page="page = $event"
          />
        </template>
      </section>
    </div>

    <LeaderboardCandidateModal
      v-model:open="candidateModalOpen"
      :entry="selectedEntry"
      :skills="skills"
      :can-schedule="canSchedule"
      @schedule="openScheduleFromModal"
    />

    <ScheduleInterviewModal
      v-model:open="scheduleModalOpen"
      :application-id="scheduleAppId ?? undefined"
      @scheduled="show('success', 'Интервью назначено кандидату')"
    />
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.subtitle {
  margin: var(--space-xs) 0 0;
}

.weight-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--font-size-s);
}

.weight-row__top {
  display: flex;
  justify-content: space-between;
  gap: var(--space-s);
}

.weight-range {
  width: 100%;
  accent-color: var(--color-primary);
}

.field-label {
  font-size: var(--font-size-s);
  font-weight: 500;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.candidate-link {
  padding: 0;
  border: none;
  background: transparent;
  font: inherit;
  font-weight: 600;
  color: var(--color-primary);
  cursor: pointer;
  text-align: left;
}

.candidate-link:hover {
  text-decoration: underline;
}

.table-card {
  overflow-x: auto;
}

.actions {
  justify-content: flex-end;
}
</style>
