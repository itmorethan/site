<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { can, hasRole, ROLES } from '@/app/permissions'
import { useSession } from '@/features/auth/useSession'
import { useLanguages } from '@/features/catalogs/queries'
import CodeEditorField from '@/features/contests/components/CodeEditorField.vue'
import ContestAttemptBar from '@/features/contests/components/ContestAttemptBar.vue'
import ContestSubmissionsCard from '@/features/contests/components/ContestSubmissionsCard.vue'
import ContestTaskStatementCard from '@/features/contests/components/ContestTaskStatementCard.vue'
import {
  useContest,
  useContestAttempts,
  useContestTasks,
  useFinishContestAttempt,
  useStartContestAttempt,
  useTaskTests,
} from '@/features/contests/queries'
import { useCreateSubmission, useSubmissions } from '@/features/contests/submissionsQueries'
import type { ContestAttempt } from '@/features/contests/types'
import { formatCountdown, useNow } from '@/shared/composables/useCountdown'
import { useNotifications } from '@/shared/composables/useNotifications'
import { useTheme } from '@/shared/composables/useTheme'
import {
  BaseButton,
  BaseCard,
  BaseSelect,
  ConfirmModal,
  EmptyState,
  StatusBadge,
  type BadgeTone,
  type SelectOption,
} from '@/shared/ui'
import { getErrorMessage } from '@/shared/utils/errors'
import { formatDateTime, formatIsoDuration } from '@/shared/utils/format'

const { contestId } = defineProps<{ contestId: string }>()

const { person } = useSession()
const { isDark } = useTheme()
const { show, notifyError } = useNotifications()

const isCandidate = computed(() => can.isCandidate(person.value))
const canManageAttempt = computed(() => can.manageContestAttempt(person.value))

const contestQuery = useContest(() => contestId)
const attemptsQuery = useContestAttempts(() => contestId)
const languagesQuery = useLanguages()

const startAttemptMutation = useStartContestAttempt(() => contestId)
const finishAttemptMutation = useFinishContestAttempt(() => contestId)

const contest = computed(() => contestQuery.data.value ?? null)
const attempts = computed(() => attemptsQuery.data.value ?? [])
const languages = computed(() => languagesQuery.data.value ?? [])

const myAttempts = computed(() => {
  const currentId = person.value?.id
  if (!currentId) return attempts.value
  return isCandidate.value ? attempts.value : attempts.value.filter((a) => a.personId === currentId)
})

const { nowMs, refresh: refreshNow } = useNow({
  enabled: () => myAttempts.value.some((a) => a.active),
  stopAt: () => {
    const active = myAttempts.value.find((a) => a.active)
    return active ? new Date(active.expiresAt).getTime() : null
  },
  onExpire: () => {
    void attemptsQuery.refetch()
  },
})

const activeAttempt = computed<ContestAttempt | null>(
  () => myAttempts.value.find((a) => a.active && new Date(a.expiresAt).getTime() > nowMs.value) ?? null,
)

const canViewTasks = computed(() => {
  if (isCandidate.value) return activeAttempt.value !== null
  return hasRole(person.value, ROLES.RECRUITERS)
})
const canViewTests = computed(() => {
  if (isCandidate.value) return activeAttempt.value !== null
  return can.manageContests(person.value)
})
const tasksQuery = useContestTasks(() => contestId, canViewTasks)
const tasks = computed(() => (canViewTasks.value ? tasksQuery.data.value ?? [] : []))

const loading = computed(
  () =>
    contestQuery.isPending.value ||
    attemptsQuery.isPending.value ||
    (canViewTasks.value && tasksQuery.isPending.value),
)
const errorMessage = computed(() => {
  const err = contestQuery.error.value ?? (canViewTasks.value ? tasksQuery.error.value : null)
  return err ? getErrorMessage(err, 'Не удалось загрузить контест') : null
})

const remainingLabel = computed(() => {
  if (!activeAttempt.value) return '00:00'
  const seconds = Math.max(0, Math.floor((new Date(activeAttempt.value.expiresAt).getTime() - nowMs.value) / 1000))
  return formatCountdown(seconds)
})

const canStartAttempt = computed(
  () =>
    canManageAttempt.value &&
    !activeAttempt.value &&
    contest.value !== null &&
    myAttempts.value.length < contest.value.maxAttempts,
)

const startingAttempt = computed(() => startAttemptMutation.isPending.value)
const finishingAttempt = computed(() => finishAttemptMutation.isPending.value)
const finishModalOpen = ref(false)

function attemptStatus(attempt: ContestAttempt): { label: string; tone: BadgeTone } {
  if (attempt.active && new Date(attempt.expiresAt).getTime() > nowMs.value) {
    return { label: 'Активна', tone: 'success' }
  }
  if (attempt.finishedAt) return { label: 'Завершена', tone: 'neutral' }
  return { label: 'Время истекло', tone: 'warning' }
}

async function startAttempt() {
  try {
    const created = await startAttemptMutation.mutateAsync()
    refreshNow()
    show('success', `Попытка #${created.attemptNumber} начата`)
  } catch (e) {
    notifyError(e, 'Не удалось начать попытку')
  }
}

async function confirmFinishAttempt() {
  if (!activeAttempt.value) return
  try {
    await finishAttemptMutation.mutateAsync(activeAttempt.value.id)
    finishModalOpen.value = false
    show('info', 'Попытка завершена')
  } catch (e) {
    notifyError(e, 'Не удалось завершить попытку')
  }
}

const selectedTaskId = ref<string | null>(null)
const selectedLanguageId = ref('')
const selectedAttemptId = ref('')
const sourceCode = ref('')

watch(
  () => contestId,
  () => {
    selectedTaskId.value = null
    selectedAttemptId.value = ''
    sourceCode.value = ''
  },
)

watch(
  tasks,
  (list) => {
    if (!selectedTaskId.value && list.length) {
      selectedTaskId.value = list[0].id
    }
  },
  { immediate: true },
)

watch(
  languages,
  (list) => {
    if (!list.length) {
      selectedLanguageId.value = ''
    } else if (!list.some((lang) => lang.id === selectedLanguageId.value)) {
      selectedLanguageId.value = list[0].id
    }
  },
  { immediate: true },
)

const activeTask = computed(() => tasks.value.find((task) => task.id === selectedTaskId.value) ?? null)
const activeLanguage = computed(() => languages.value.find((lang) => lang.id === selectedLanguageId.value) ?? null)

const languageOptions = computed<SelectOption[]>(() =>
  languages.value.map((lang) => ({ value: lang.id, label: `${lang.name} ${lang.version}` })),
)

const attemptFilterOptions = computed<SelectOption[]>(() =>
  myAttempts.value.map((a) => ({ value: a.id, label: `Попытка #${a.attemptNumber}` })),
)

const testsQuery = useTaskTests(selectedTaskId, canViewTests)
const openTests = computed(() => (testsQuery.data.value ?? []).filter((t) => !t.hidden))

const submissionsFilter = computed(() => ({
  contestId,
  contestAttemptId: selectedAttemptId.value || undefined,
  taskId: selectedTaskId.value ?? undefined,
  size: 20,
}))
const submissionsQuery = useSubmissions(submissionsFilter, () => canViewTasks.value && Boolean(selectedTaskId.value))
const submissions = computed(() => submissionsQuery.data.value?.content ?? [])

const createSubmissionMutation = useCreateSubmission()
const submitting = computed(() => createSubmissionMutation.isPending.value)

async function submitSolution() {
  if (!activeAttempt.value) {
    show('warning', 'Чтобы отправить решение, сначала начните попытку контеста')
    return
  }
  if (!selectedTaskId.value || !selectedLanguageId.value || !sourceCode.value.trim()) {
    show('warning', 'Выберите язык и напишите код решения перед отправкой')
    return
  }
  try {
    await createSubmissionMutation.mutateAsync({
      contestId,
      taskId: selectedTaskId.value,
      languageId: selectedLanguageId.value,
      sourceCode: sourceCode.value,
    })
    show('success', 'Решение отправлено на проверку')
  } catch (e) {
    notifyError(e, 'Не удалось отправить решение')
  }
}
</script>

<template>
  <div class="page page-wide">
    <div class="back-link">
      <RouterLink :to="{ name: 'contests' }">← Все контесты</RouterLink>
    </div>

    <EmptyState v-if="errorMessage" tone="danger" title="Не удалось открыть контест" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка контеста…" />

    <template v-else-if="contest">
      <div class="page-header">
        <div>
          <h1>{{ contest.name }}</h1>
          <p class="muted contest-meta">
            Длительность попытки: {{ formatIsoDuration(contest.duration) }} · Лимит попыток: {{ contest.maxAttempts }}
          </p>
        </div>
      </div>

      <ContestAttemptBar
        v-if="canManageAttempt"
        :contest="contest"
        :active-attempt="activeAttempt"
        :attempts-count="myAttempts.length"
        :remaining-label="remainingLabel"
        :can-start="canStartAttempt"
        :starting="startingAttempt"
        :finishing="finishingAttempt"
        @start="startAttempt"
        @finish="finishModalOpen = true"
      />

      <EmptyState
        v-if="!canViewTasks && isCandidate"
        :title="canStartAttempt ? 'Задачи откроются после начала попытки' : 'Попытки контеста исчерпаны'"
        :description="
          canStartAttempt
            ? `Нажмите «Начать попытку», чтобы увидеть условия задач и отправлять решения. После старта запустится таймер на ${formatIsoDuration(contest.duration)}.`
            : 'Доступ к условиям задач закрыт, так как у вас нет активной попытки.'
        "
      >
        <template v-if="canStartAttempt" #actions>
          <BaseButton variant="primary" :loading="startingAttempt" @click="startAttempt">
            Начать попытку
          </BaseButton>
        </template>
      </EmptyState>

      <EmptyState
        v-else-if="!canViewTasks"
        title="Просмотр задач недоступен для вашей роли"
        description="Вы можете просматривать общую информацию о контесте и историю попыток."
      />

      <EmptyState v-else-if="!tasks.length" title="В контесте пока нет задач" />

      <div v-else class="page-sidebar">
        <BaseCard tag="aside" padding="sm" class="stack-sm">
          <h3>Задачи ({{ tasks.length }})</h3>
          <button
            v-for="(task, index) in tasks"
            :key="task.id"
            type="button"
            class="task-tab"
            :class="{ 'task-tab--active': task.id === selectedTaskId }"
            @click="selectedTaskId = task.id"
          >
            <span class="task-tab__idx">{{ index + 1 }}.</span>
            <span>{{ task.name }}</span>
          </button>
        </BaseCard>

        <div v-if="activeTask" class="stack">
          <ContestTaskStatementCard :task="activeTask" :open-tests="openTests" />

          <BaseCard v-if="isCandidate" class="stack">
            <div class="editor-toolbar">
              <h2>Решение</h2>
              <div class="row">
                <BaseSelect
                  v-model="selectedLanguageId"
                  class="lang-select"
                  placeholder="Выберите язык"
                  :options="languageOptions"
                />
                <BaseButton
                  variant="primary"
                  :loading="submitting"
                  :disabled="!activeAttempt"
                  @click="submitSolution"
                >
                  Отправить решение
                </BaseButton>
              </div>
            </div>

            <p v-if="!activeAttempt" class="muted">
              Чтобы отправлять решения на проверку, начните попытку контеста.
            </p>

            <CodeEditorField v-model="sourceCode" :language="activeLanguage?.name" :dark="isDark" />
          </BaseCard>

          <ContestSubmissionsCard
            v-model:attempt-id="selectedAttemptId"
            :submissions="submissions"
            :show-candidate="!isCandidate"
            :attempt-options="attemptFilterOptions"
          />
        </div>
      </div>

      <BaseCard v-if="myAttempts.length" padding="none" class="table-card attempts-history">
        <div class="table-card__header">
          <h2>История попыток</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>Попытка</th>
              <th>Статус</th>
              <th>Начата</th>
              <th>Истекает / Завершена</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="attempt in myAttempts" :key="attempt.id">
              <td><strong>#{{ attempt.attemptNumber }}</strong></td>
              <td>
                <StatusBadge :tone="attemptStatus(attempt).tone" :label="attemptStatus(attempt).label" />
              </td>
              <td class="muted">{{ formatDateTime(attempt.startedAt) }}</td>
              <td class="muted">
                {{ attempt.finishedAt ? formatDateTime(attempt.finishedAt) : formatDateTime(attempt.expiresAt) }}
              </td>
            </tr>
          </tbody>
        </table>
      </BaseCard>
    </template>

    <ConfirmModal
      v-model:open="finishModalOpen"
      title="Завершить текущую попытку?"
      message="После завершения попытки вы не сможете отправлять решения в её рамках."
      confirm-label="Завершить"
      danger
      :loading="finishingAttempt"
      @confirm="confirmFinishAttempt"
    />
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.contest-meta {
  margin: var(--space-xs) 0 0;
}

.attempts-history {
  margin-top: var(--space-l);
}

.task-tab {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  width: 100%;
  text-align: left;
  font: inherit;
  font-size: var(--font-size-s);
  padding: 10px 12px;
  border-radius: var(--radius-s);
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
}

.task-tab:hover {
  background: var(--color-surface-subtle);
}

.task-tab--active {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 600;
}

.task-tab__idx {
  opacity: 0.7;
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.editor-toolbar h2 {
  margin: 0;
}

.lang-select {
  min-width: 200px;
}

.table-card {
  overflow-x: auto;
}

.table-card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  padding: var(--space-l) var(--space-l) var(--space-s);
}

.table-card__header h2 {
  margin: 0;
}
</style>
