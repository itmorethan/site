<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { ApiError } from '@/api/http'
import type { ContestAttempt } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import CodeEditorField from '@/components/CodeEditorField.vue'
import {
  BaseButton,
  BaseCard,
  BaseModal,
  BaseSelect,
  ConfirmModal,
  EmptyState,
  StatusBadge,
  type BadgeTone,
  type SelectOption,
} from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import {
  useContest,
  useContestAttempts,
  useContestTasks,
  useFinishContestAttempt,
  useStartContestAttempt,
  useTaskTests,
} from '@/composables/useContests'
import { useLanguages } from '@/composables/useInterviews'
import { useSession } from '@/composables/useSession'
import { useCreateSubmission, useSubmissions, useSubmissionSource } from '@/composables/useSubmissions'
import { useTheme } from '@/composables/useTheme'
import {
  formatDateTime,
  formatIsoDuration,
  submissionStatusLabel,
  submissionStatusTone,
  submissionVerdictLabel,
  submissionVerdictTone,
} from '@/utils/format'

const { contestId } = defineProps<{ contestId: string }>()

const { person } = useSession()
const { isDark } = useTheme()
const { banners, show, dismiss } = useBanners()

const isCandidate = computed(() => person.value?.role === 'CANDIDATE')
const canManageAttempt = computed(() => person.value?.role === 'CANDIDATE' || person.value?.role === 'ADMIN')

const contestQuery = useContest(() => contestId)
const attemptsQuery = useContestAttempts(() => contestId)
const languagesQuery = useLanguages()

const startAttemptMutation = useStartContestAttempt(() => contestId)
const finishAttemptMutation = useFinishContestAttempt(() => contestId)

const contest = computed(() => contestQuery.data.value ?? null)
const attempts = computed(() => attemptsQuery.data.value ?? [])
const languages = computed(() => languagesQuery.data.value ?? [])

const nowMs = ref(Date.now())
let timerId: ReturnType<typeof setInterval> | null = null

const myAttempts = computed(() => {
  const currentId = person.value?.id
  if (!currentId) return attempts.value
  return isCandidate.value ? attempts.value : attempts.value.filter((a) => a.personId === currentId)
})

const activeAttempt = computed<ContestAttempt | null>(
  () => myAttempts.value.find((a) => a.active && new Date(a.expiresAt).getTime() > nowMs.value) ?? null,
)

const canViewTasks = computed(() => {
  const role = person.value?.role
  if (role === 'CANDIDATE') return activeAttempt.value !== null
  return ['HR', 'TEAM_LEAD', 'ADMIN'].includes(role ?? '')
})
const canViewTests = computed(() => {
  const role = person.value?.role
  if (role === 'CANDIDATE') return activeAttempt.value !== null
  return ['TEAM_LEAD', 'ADMIN'].includes(role ?? '')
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
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить контест'
})

const remainingSeconds = computed(() => {
  if (!activeAttempt.value) return 0
  return Math.max(0, Math.floor((new Date(activeAttempt.value.expiresAt).getTime() - nowMs.value) / 1000))
})

const remainingLabel = computed(() => {
  const total = remainingSeconds.value
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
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

watch(
  activeAttempt,
  (attempt) => {
    if (timerId !== null) {
      clearInterval(timerId)
      timerId = null
    }
    if (!attempt) return
    const expiresAtMs = new Date(attempt.expiresAt).getTime()
    timerId = setInterval(() => {
      nowMs.value = Date.now()
      if (nowMs.value >= expiresAtMs) {
        if (timerId !== null) {
          clearInterval(timerId)
          timerId = null
        }
        void attemptsQuery.refetch()
      }
    }, 1000)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (timerId !== null) clearInterval(timerId)
})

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
    nowMs.value = Date.now()
    show('success', `Попытка #${created.attemptNumber} начата`)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось начать попытку')
  }
}

async function confirmFinishAttempt() {
  if (!activeAttempt.value) return
  try {
    await finishAttemptMutation.mutateAsync(activeAttempt.value.id)
    finishModalOpen.value = false
    show('info', 'Попытка завершена')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось завершить попытку')
  }
}

const selectedTaskId = ref<string | null>(null)
const selectedLanguageId = ref('')
const selectedAttemptId = ref('')
const sourceCode = ref('')
const viewedSubmissionId = ref<string | null>(null)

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

const sourceQuery = useSubmissionSource(viewedSubmissionId)
const sourceLoading = computed(() => sourceQuery.isPending.value)
const viewedSource = computed(() => sourceQuery.data.value ?? '')
const sourceModalOpen = computed({
  get: () => viewedSubmissionId.value !== null,
  set: (value: boolean) => {
    if (!value) viewedSubmissionId.value = null
  },
})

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
    show('danger', e instanceof ApiError ? e.message : 'Не удалось отправить решение')
  }
}
</script>

<template>
  <div class="page page-wide">
    <div class="back-link">
      <RouterLink :to="{ name: 'contests' }">← Все контесты</RouterLink>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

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

      <BaseCard v-if="canManageAttempt" class="attempt-bar">
        <div v-if="activeAttempt" class="attempt-bar__content">
          <div class="attempt-bar__info">
            <StatusBadge tone="success" :label="`Попытка #${activeAttempt.attemptNumber} активна`" />
            <span class="attempt-bar__timer mono">Осталось: {{ remainingLabel }}</span>
            <span class="muted">до {{ formatDateTime(activeAttempt.expiresAt) }}</span>
          </div>
          <BaseButton size="sm" variant="danger" :loading="finishingAttempt" @click="finishModalOpen = true">
            Завершить попытку
          </BaseButton>
        </div>

        <div v-else class="attempt-bar__content">
          <div class="attempt-bar__info">
            <span>
              Использовано попыток: <strong>{{ myAttempts.length }}</strong> из <strong>{{ contest.maxAttempts }}</strong>
            </span>
            <StatusBadge
              v-if="myAttempts.length >= contest.maxAttempts"
              tone="neutral"
              label="Попытки исчерпаны"
            />
          </div>
          <BaseButton v-if="canStartAttempt" variant="primary" :loading="startingAttempt" @click="startAttempt">
            Начать попытку
          </BaseButton>
        </div>
      </BaseCard>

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
          <BaseCard>
            <div class="task-header">
              <h2>{{ activeTask.name }}</h2>
              <div class="row">
                <StatusBadge tone="neutral" :label="`Время: ${activeTask.timeLimit} мс`" />
                <StatusBadge tone="neutral" :label="`Память: ${activeTask.memoryLimit} МБ`" />
              </div>
            </div>
            <p class="task-description">{{ activeTask.description || 'Описание отсутствует.' }}</p>

            <template v-if="openTests.length">
              <h3 class="tests-title">Примеры тестов</h3>
              <div class="tests-grid">
                <div v-for="(test, idx) in openTests" :key="test.id" class="test-box">
                  <div class="muted">Тест #{{ idx + 1 }}</div>
                  <div class="test-pair">
                    <div>
                      <div class="test-label">Ввод</div>
                      <pre class="test-pre mono">{{ test.input }}</pre>
                    </div>
                    <div>
                      <div class="test-label">Вывод</div>
                      <pre class="test-pre mono">{{ test.output }}</pre>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </BaseCard>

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

          <BaseCard padding="none" class="table-card">
            <div class="table-card__header">
              <h2>Посылки</h2>
              <BaseSelect
                v-if="attemptFilterOptions.length > 1"
                v-model="selectedAttemptId"
                class="attempt-select"
                placeholder="Все попытки"
                :options="attemptFilterOptions"
              />
            </div>
            <div v-if="!submissions.length" class="table-card__empty muted">Посылок по этой задаче пока нет.</div>
            <table v-else>
              <thead>
                <tr>
                  <th>#</th>
                  <th v-if="!isCandidate">Кандидат</th>
                  <th>Язык</th>
                  <th>Статус / Вердикт</th>
                  <th>Ресурсы</th>
                  <th>AI-оценка</th>
                  <th>Время</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="sub in submissions" :key="sub.id">
                  <td>{{ sub.attempt }}</td>
                  <td v-if="!isCandidate">{{ sub.sender.name }}</td>
                  <td>{{ sub.language.name }} {{ sub.language.version }}</td>
                  <td>
                    <StatusBadge
                      v-if="sub.result?.verdict"
                      :tone="submissionVerdictTone[sub.result.verdict]"
                      :label="submissionVerdictLabel[sub.result.verdict]"
                    />
                    <StatusBadge
                      v-else
                      :tone="submissionStatusTone[sub.status]"
                      :label="submissionStatusLabel[sub.status]"
                    />
                  </td>
                  <td class="muted">
                    <template v-if="sub.result?.executionTime != null || sub.result?.memoryUsed != null">
                      {{ sub.result?.executionTime ?? '—' }} мс · {{ sub.result?.memoryUsed ?? '—' }} КБ
                    </template>
                    <template v-else>—</template>
                  </td>
                  <td>
                    <strong>{{ sub.aiScore !== null ? `${sub.aiScore}/100` : '—' }}</strong>
                  </td>
                  <td class="muted">{{ formatDateTime(sub.submittedAt) }}</td>
                  <td>
                    <BaseButton size="sm" variant="secondary" @click="viewedSubmissionId = sub.id">Код</BaseButton>
                  </td>
                </tr>
              </tbody>
            </table>
          </BaseCard>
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

    <BaseModal v-model:open="sourceModalOpen" title="Исходный код посылки" size="lg">
      <p v-if="sourceLoading" class="muted">Загрузка…</p>
      <pre v-else class="code-preview mono">{{ viewedSource || '(пусто)' }}</pre>
      <template #footer>
        <BaseButton variant="secondary" @click="sourceModalOpen = false">Закрыть</BaseButton>
      </template>
    </BaseModal>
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

.attempt-bar {
  margin-bottom: var(--space-l);
}

.attempts-history {
  margin-top: var(--space-l);
}

.attempt-bar__content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.attempt-bar__info {
  display: flex;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.attempt-bar__timer {
  font-weight: 700;
  font-size: var(--font-size-m);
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

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
  margin-bottom: var(--space-s);
}

.task-header h2 {
  margin: 0;
}

.task-description {
  white-space: pre-line;
}

.tests-title {
  margin-top: var(--space-l);
  margin-bottom: var(--space-s);
}

.tests-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.test-box {
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
}

.test-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
  margin-top: var(--space-s);
}

.test-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  margin-bottom: var(--space-xs);
}

.test-pre {
  margin: 0;
  padding: var(--space-s);
  border-radius: var(--radius-s);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-s);
  white-space: pre-wrap;
  overflow-x: auto;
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

.attempt-select {
  min-width: 180px;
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

.table-card__empty {
  padding: 0 var(--space-l) var(--space-l);
}

.code-preview {
  white-space: pre-wrap;
  margin: 0;
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-s);
  overflow-x: auto;
}

@media (max-width: 720px) {
  .test-pair {
    grid-template-columns: 1fr;
  }
}
</style>
