<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import type { VacancyStatus } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import {
  BaseButton,
  BaseCard,
  BaseSelect,
  ConfirmModal,
  EmptyState,
  SkillTag,
  StatusBadge,
  type SelectOption,
} from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { useContests } from '@/composables/useContests'
import { useSession } from '@/composables/useSession'
import {
  useAttachContestToVacancy,
  useDeleteVacancy,
  useDetachContestFromVacancy,
  useUpdateVacancyStatus,
  useVacancy,
  useVacancyContests,
} from '@/composables/useVacancies'
import {
  formatDate,
  formatDateTime,
  formatIsoDuration,
  formatSalary,
  vacancyStatusLabel,
  vacancyStatusTone,
} from '@/utils/format'

const { vacancyId } = defineProps<{ vacancyId: string }>()

const route = useRoute()
const router = useRouter()
const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const vacancyQuery = useVacancy(() => vacancyId)
const contestsQuery = useVacancyContests(() => vacancyId)
const deleteMutation = useDeleteVacancy()
const statusMutation = useUpdateVacancyStatus(() => vacancyId)
const attachContestMutation = useAttachContestToVacancy(() => vacancyId)
const detachContestMutation = useDetachContestFromVacancy(() => vacancyId)

const vacancy = computed(() => vacancyQuery.data.value ?? null)
const contests = computed(() => contestsQuery.data.value ?? [])
const loading = computed(() => vacancyQuery.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)
const updatingStatus = computed(() => statusMutation.isPending.value)
const attachingContest = computed(() => attachContestMutation.isPending.value)

const isTeamLead = computed(() => person.value?.role === 'TEAM_LEAD')
const isOwnTeamVacancy = computed(
  () => isTeamLead.value && Boolean(vacancy.value && person.value?.team?.id === vacancy.value.team.id),
)
const canManageContests = computed(
  () => isOwnTeamVacancy.value && (vacancy.value?.status === 'DRAFT' || vacancy.value?.status === 'OPEN'),
)
const canChangeStatus = computed(
  () => person.value?.role === 'HR' || isOwnTeamVacancy.value,
)
const isStaff = computed(() => ['HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'].includes(person.value?.role ?? ''))
const canViewLeaderboard = computed(() => ['TEAM_LEAD', 'HR', 'ADMIN'].includes(person.value?.role ?? ''))

const allContestsQuery = useContests({ size: 100 }, canManageContests)
const attachedContestIds = computed(() => new Set(contests.value.map((c) => c.id)))
const availableContestOptions = computed<SelectOption[]>(() =>
  (allContestsQuery.data.value?.content ?? [])
    .filter((c) => !attachedContestIds.value.has(c.id))
    .map((c) => ({ value: c.id, label: c.name })),
)
const selectedContestId = ref('')

const selectedStatus = ref<VacancyStatus>('OPEN')
const deleteModalOpen = ref(false)

watch(
  vacancy,
  (val) => {
    if (val) selectedStatus.value = val.status
  },
  { immediate: true },
)

const statusOptions: SelectOption[] = [
  { value: 'DRAFT', label: vacancyStatusLabel.DRAFT },
  { value: 'OPEN', label: vacancyStatusLabel.OPEN },
  { value: 'CLOSED', label: vacancyStatusLabel.CLOSED },
  { value: 'ARCHIVE', label: vacancyStatusLabel.ARCHIVE },
]

const errorMessage = computed(() => {
  const err = vacancyQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить вакансию'
})

async function applyStatus() {
  if (!vacancy.value || selectedStatus.value === vacancy.value.status) return
  try {
    const result = await statusMutation.mutateAsync(selectedStatus.value)
    const rejectedCount = result.rejectedApplicationIds.length
    const suffix = rejectedCount > 0 ? ` Автоматически отклонено заявок: ${rejectedCount}.` : ''
    show('success', `Статус вакансии изменён на «${vacancyStatusLabel[result.vacancy.status]}».${suffix}`)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось изменить статус вакансии')
  }
}

async function confirmDelete() {
  try {
    await deleteMutation.mutateAsync(vacancyId)
    deleteModalOpen.value = false
    await router.replace({ name: 'vacancies' })
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить вакансию')
  }
}

async function attachContest() {
  if (!selectedContestId.value) return
  try {
    await attachContestMutation.mutateAsync(selectedContestId.value)
    selectedContestId.value = ''
    show('success', 'Контест привязан к вакансии')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось привязать контест')
  }
}

async function detachContest(contestId: string) {
  try {
    await detachContestMutation.mutateAsync(contestId)
    show('success', 'Контест отвязан от вакансии')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось отвязать контест')
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <RouterLink :to="{ name: 'vacancies' }">← Все вакансии</RouterLink>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <EmptyState v-if="errorMessage" tone="danger" title="Не удалось открыть вакансию" :description="errorMessage">
      <template #actions>
        <BaseButton variant="secondary" :to="{ name: 'vacancies' }">К каталогу вакансий</BaseButton>
      </template>
    </EmptyState>
    <EmptyState v-else-if="loading" title="Загрузка вакансии…" />

    <div v-else-if="vacancy" class="stack">
      <BaseCard padding="lg" class="hero">
        <div class="hero__top">
          <h1>{{ vacancy.title }}</h1>
          <StatusBadge :tone="vacancyStatusTone[vacancy.status]" :label="vacancyStatusLabel[vacancy.status]" />
        </div>

        <div class="hero__salary">{{ formatSalary(vacancy.salary) }}</div>

        <div class="hero__meta">
          <span><strong>{{ vacancy.company.name }}</strong></span>
          <span class="muted">· Команда: {{ vacancy.team.name }}</span>
          <span v-if="vacancy.city" class="muted">· {{ vacancy.city }}</span>
          <span class="muted">· Опубликована {{ formatDate(vacancy.createdAt) }}</span>
          <span v-if="vacancy.closedAt" class="muted">· Закрыта {{ formatDate(vacancy.closedAt) }}</span>
        </div>

        <div class="row hero__actions">
          <BaseButton
            v-if="!person && vacancy.status === 'OPEN'"
            variant="primary"
            :to="{ name: 'login', query: { redirect: route.fullPath } }"
          >
            Войти, чтобы откликнуться
          </BaseButton>
          <BaseButton
            v-else-if="person?.role === 'CANDIDATE' && vacancy.status === 'OPEN'"
            variant="primary"
            :to="{ name: 'vacancy-apply', params: { vacancyId: vacancy.id } }"
          >
            Откликнуться
          </BaseButton>

          <BaseButton
            v-if="isStaff"
            variant="secondary"
            :to="{ name: 'applications', query: { vacancyId: vacancy.id } }"
          >
            Отклики
          </BaseButton>
          <BaseButton
            v-if="canViewLeaderboard"
            variant="secondary"
            :to="{ name: 'vacancy-leaderboard', params: { vacancyId: vacancy.id } }"
          >
            Лидерборд
          </BaseButton>

          <template v-if="isOwnTeamVacancy">
            <BaseButton variant="secondary" :to="{ name: 'vacancy-edit', params: { vacancyId: vacancy.id } }">
              Редактировать
            </BaseButton>
            <BaseButton variant="danger" @click="deleteModalOpen = true">Удалить</BaseButton>
          </template>
        </div>

        <div v-if="canChangeStatus" class="status-controls">
          <BaseSelect v-model="selectedStatus" class="status-controls__select" :options="statusOptions" />
          <BaseButton
            size="sm"
            variant="secondary"
            :loading="updatingStatus"
            :disabled="selectedStatus === vacancy.status"
            @click="applyStatus"
          >
            Изменить статус
          </BaseButton>
        </div>
      </BaseCard>

      <BaseCard>
        <h2>Описание вакансии</h2>
        <p class="description">{{ vacancy.description }}</p>

        <template v-if="vacancy.skills.length">
          <h3 class="skills-title">Ключевые навыки</h3>
          <div class="skills-wrap">
            <SkillTag v-for="skill in vacancy.skills" :key="skill.id" :label="skill.name" />
          </div>
        </template>
      </BaseCard>

      <BaseCard v-if="contests.length || canManageContests" class="stack">
        <h2>Тестовые контесты</h2>

        <form v-if="canManageContests" class="row" @submit.prevent="attachContest">
          <BaseSelect
            v-model="selectedContestId"
            class="attach-contest-select"
            placeholder="Привязать контест к вакансии"
            :options="availableContestOptions"
          />
          <BaseButton size="sm" variant="primary" type="submit" :loading="attachingContest" :disabled="!selectedContestId">
            Привязать
          </BaseButton>
        </form>

        <p v-if="!contests.length" class="muted">К вакансии пока не привязано ни одного контеста.</p>

        <div v-else class="stack-sm">
          <div v-for="contest in contests" :key="contest.id" class="contest-row">
            <div>
              <strong>{{ contest.name }}</strong>
              <div class="muted">
                {{ formatDateTime(contest.scheduledTime) }} — {{ formatDateTime(contest.endTime) }}
                · длительность {{ formatIsoDuration(contest.duration) }}
              </div>
            </div>
            <div class="row">
              <BaseButton
                v-if="person && ['CANDIDATE', 'HR', 'TEAM_LEAD', 'ADMIN'].includes(person.role)"
                size="sm"
                variant="secondary"
                :to="{ name: 'contest-solve', params: { contestId: contest.id } }"
              >
                Открыть
              </BaseButton>
              <BaseButton v-if="canManageContests" size="sm" variant="danger" @click="detachContest(contest.id)">
                Отвязать
              </BaseButton>
            </div>
          </div>
        </div>
      </BaseCard>
    </div>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить вакансию?"
      message="Вакансия будет удалена без возможности восстановления."
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.hero {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.hero__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.hero__top h1 {
  margin: 0;
}

.hero__salary {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-text);
}

.hero__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: var(--font-size-s);
}

.hero__actions {
  margin-top: var(--space-s);
}

.status-controls {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  flex-wrap: wrap;
  margin-top: var(--space-s);
  padding-top: var(--space-m);
  border-top: 1px solid var(--color-border);
}

.status-controls__select {
  min-width: 180px;
}

.attach-contest-select {
  flex: 1;
  min-width: 240px;
}

.description {
  white-space: pre-line;
  color: var(--color-text);
}

.skills-title {
  margin-top: var(--space-l);
  margin-bottom: var(--space-s);
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-s);
}

.contest-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  padding: var(--space-s) 0;
  border-bottom: 1px solid var(--color-border);
}

.contest-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
</style>
