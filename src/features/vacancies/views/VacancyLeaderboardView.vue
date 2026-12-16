<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { LeaderboardEntry } from '@/features/vacancies/types'
import type { ApplicationStatus } from '@/shared/api/types'
import type { LeaderboardFilter } from '@/features/vacancies/api'
import LeaderboardCandidateModal from '@/features/vacancies/components/LeaderboardCandidateModal.vue'
import ScheduleInterviewModal from '@/features/interviews/components/ScheduleInterviewModal.vue'
import {
  PageHeader,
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
import { useSkills } from '@/features/catalogs/queries'
import { useDebouncedRef } from '@/shared/composables/useDebouncedRef'
import { useNotifications } from '@/shared/composables/useNotifications'
import { useSession } from '@/features/auth/useSession'
import { useVacancy, useVacancyLeaderboard } from '@/features/vacancies/queries'
import { can } from '@/app/permissions'
import { applicationStatusLabel, applicationStatusTone } from '@/shared/utils/format'

const { vacancyId } = defineProps<{ vacancyId: string }>()

const backTo = computed(() => ({ name: 'vacancy-detail', params: { vacancyId } }))

const { person } = useSession()
const { show } = useNotifications()
const canSchedule = computed(() => can.scheduleInterview(person.value))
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
  <div class="page">
    <div class="work">
      <section class="work__main">
        <PageHeader
          title="Лидерборд кандидатов"
          :subtitle="vacancy ? `${vacancy.title} · ${vacancy.company.name}` : undefined"
          :crumbs="[{ label: 'Вакансия', to: backTo }, { label: 'Лидерборд' }]"
        />

        <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
        <EmptyState v-else-if="loading" title="Рассчитываем рейтинг кандидатов…" />
        <EmptyState
          v-else-if="!entries.length"
          title="Кандидатов в рейтинге нет"
          description="Попробуйте ослабить фильтры или дождитесь новых откликов и оценок."
        />

        <template v-else>
          <BaseCard padding="none">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th class="num">#</th>
                    <th>Кандидат</th>
                    <th>Статус</th>
                    <th class="num">Итоговый балл</th>
                    <th><span class="visually-hidden">Действия</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(entry, idx) in entries" :key="entry.applicationId">
                    <td class="num muted">{{ page * 20 + idx + 1 }}</td>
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
                    <td class="num"><strong>{{ entry.score.toFixed(2) }}</strong></td>
                    <td class="r">
                      <BaseButton
                        v-if="canSchedule"
                        size="sm"
                        variant="secondary"
                        icon="calendar"
                        @click="scheduleAppId = entry.applicationId"
                      >
                        Интервью
                      </BaseButton>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </BaseCard>

          <PaginationBar
            :page="page"
            :total-pages="totalPages"
            :total-elements="totalElements"
            :page-size="20"
            noun="кандидатов"
            @update:page="page = $event"
          />
        </template>
      </section>

      <BaseCard tag="aside" class="work__side" title="Веса и фильтры">
        <template #actions>
          <BaseButton size="sm" variant="tertiary" @click="resetWeights">Сбросить</BaseButton>
        </template>
        <div class="stack">
          <div class="stack-sm">
            <label v-for="field in WEIGHT_FIELDS" :key="field.key" class="weight-row">
              <span class="weight-row__top">
                <span>{{ field.label }}</span>
                <strong class="tnum">{{ weights[field.key].toFixed(1) }}</strong>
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
            <span class="t-label">Навыки</span>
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
        </div>
      </BaseCard>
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

.candidate-link {
  padding: 0;
  border: none;
  background: transparent;
  font: inherit;
  font-weight: 600;
  color: var(--color-primary-text);
  cursor: pointer;
  text-align: left;
}

.candidate-link:hover {
  text-decoration: underline;
}

</style>
