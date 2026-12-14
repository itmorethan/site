<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useContestAttempts, useFinishContestAttempt } from '@/features/contests/queries'
import { useSubmissions, useSubmissionSource } from '@/features/contests/submissionsQueries'
import type { ContestAttempt } from '@/features/contests/types'
import type { Task } from '@/features/tasks/types'
import type { SubmissionStatus } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import {
  BaseButton,
  BaseCard,
  BaseModal,
  BaseSelect,
  StatusBadge,
  type BadgeTone,
  type SelectOption,
} from '@/shared/ui'
import {
  formatDateTime,
  submissionStatusLabel,
  submissionStatusTone,
  submissionVerdictLabel,
  submissionVerdictTone,
} from '@/shared/utils/format'

const statusFilterOptions: SelectOption[] = [
  { value: 'QUEUED', label: submissionStatusLabel.QUEUED },
  { value: 'RUNNING', label: submissionStatusLabel.RUNNING },
  { value: 'FINISHED', label: submissionStatusLabel.FINISHED },
  { value: 'FAILED', label: submissionStatusLabel.FAILED },
]

const { contestId, contestTasks, isAdmin } = defineProps<{
  contestId: string
  contestTasks: Task[]
  isAdmin: boolean
}>()

const { show, notifyError } = useNotifications()
const attemptsQuery = useContestAttempts(() => contestId)
const finishAttemptMutation = useFinishContestAttempt(() => contestId)

const statusFilter = ref<SubmissionStatus | ''>('')
const taskFilter = ref('')
const attemptFilter = ref('')
const viewedSubmissionId = ref<string | null>(null)

watch(
  () => contestId,
  () => {
    statusFilter.value = ''
    taskFilter.value = ''
    attemptFilter.value = ''
    viewedSubmissionId.value = null
  },
)

const submissionsFilter = computed(() => ({
  contestId,
  contestAttemptId: attemptFilter.value || undefined,
  taskId: taskFilter.value || undefined,
  status: statusFilter.value || undefined,
  size: 30,
}))

const submissionsQuery = useSubmissions(submissionsFilter)
const attempts = computed(() => attemptsQuery.data.value ?? [])
const submissions = computed(() => submissionsQuery.data.value?.content ?? [])
const finishingAttempt = computed(() => finishAttemptMutation.isPending.value)

const senderNamesById = computed(() => {
  const map = new Map<string, string>()
  for (const sub of submissions.value) {
    map.set(sub.sender.id, sub.sender.name)
  }
  return map
})

const taskFilterOptions = computed<SelectOption[]>(() =>
  contestTasks.map((t) => ({ value: t.id, label: t.name })),
)

const sourceQuery = useSubmissionSource(viewedSubmissionId)
const sourceLoading = computed(() => sourceQuery.isPending.value)
const viewedSource = computed(() => sourceQuery.data.value ?? '')
const sourceModalOpen = computed({
  get: () => viewedSubmissionId.value !== null,
  set: (value: boolean) => {
    if (!value) viewedSubmissionId.value = null
  },
})

function attemptStatus(attempt: ContestAttempt): { label: string; tone: BadgeTone } {
  if (attempt.active) return { label: 'Активна', tone: 'success' }
  if (attempt.finishedAt) return { label: 'Завершена', tone: 'neutral' }
  return { label: 'Время истекло', tone: 'warning' }
}

function toggleAttemptFilter(attemptId: string) {
  attemptFilter.value = attemptFilter.value === attemptId ? '' : attemptId
}

async function finishAttempt(attemptId: string) {
  try {
    await finishAttemptMutation.mutateAsync(attemptId)
    show('success', 'Попытка завершена')
  } catch (e) {
    notifyError(e, 'Не удалось завершить попытку')
  }
}
</script>

<template>
  <BaseCard padding="none" class="table-card">
    <div class="table-card__header">
      <h2>Попытки участников ({{ attempts.length }})</h2>
      <BaseButton v-if="attemptFilter" size="sm" variant="secondary" @click="attemptFilter = ''">
        Сбросить фильтр попытки
      </BaseButton>
    </div>

    <div v-if="!attempts.length" class="table-card__empty muted">Попыток пока не было.</div>
    <table v-else>
      <thead>
        <tr>
          <th>Попытка</th>
          <th>Участник</th>
          <th>Статус</th>
          <th>Начата</th>
          <th>Истекает / Завершена</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="attempt in attempts" :key="attempt.id">
          <td><strong>#{{ attempt.attemptNumber }}</strong></td>
          <td>{{ senderNamesById.get(attempt.personId) ?? `${attempt.personId.slice(0, 8)}…` }}</td>
          <td>
            <StatusBadge :tone="attemptStatus(attempt).tone" :label="attemptStatus(attempt).label" />
          </td>
          <td class="muted">{{ formatDateTime(attempt.startedAt) }}</td>
          <td class="muted">
            {{ attempt.finishedAt ? formatDateTime(attempt.finishedAt) : formatDateTime(attempt.expiresAt) }}
          </td>
          <td>
            <div class="row">
              <BaseButton
                size="sm"
                :variant="attemptFilter === attempt.id ? 'primary' : 'secondary'"
                @click="toggleAttemptFilter(attempt.id)"
              >
                {{ attemptFilter === attempt.id ? 'Выбрана' : 'Посылки' }}
              </BaseButton>
              <BaseButton
                v-if="isAdmin && attempt.active"
                size="sm"
                variant="danger"
                :loading="finishingAttempt"
                @click="finishAttempt(attempt.id)"
              >
                Завершить
              </BaseButton>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </BaseCard>

  <BaseCard padding="none" class="table-card">
    <div class="table-card__header">
      <h2>Посылки участников</h2>
      <div class="row">
        <BaseSelect
          v-model="taskFilter"
          class="filter-select"
          placeholder="Все задачи"
          :options="taskFilterOptions"
        />
        <BaseSelect
          v-model="statusFilter"
          class="filter-select"
          placeholder="Все статусы"
          :options="statusFilterOptions"
        />
      </div>
    </div>

    <div v-if="!submissions.length" class="table-card__empty muted">Посылок пока нет.</div>
    <table v-else>
      <thead>
        <tr>
          <th>Кандидат</th>
          <th>Язык</th>
          <th>Посылка</th>
          <th>Статус / Вердикт</th>
          <th>AI-оценка</th>
          <th>Время</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="sub in submissions" :key="sub.id">
          <td><strong>{{ sub.sender.name }}</strong></td>
          <td>{{ sub.language.name }} {{ sub.language.version }}</td>
          <td>#{{ sub.attempt }}</td>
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
          <td>{{ sub.aiScore !== null ? `${sub.aiScore}/100` : '—' }}</td>
          <td class="muted">{{ formatDateTime(sub.submittedAt) }}</td>
          <td>
            <BaseButton size="sm" variant="secondary" @click="viewedSubmissionId = sub.id">Код</BaseButton>
          </td>
        </tr>
      </tbody>
    </table>

    <BaseModal v-model:open="sourceModalOpen" title="Исходный код посылки" size="lg">
      <p v-if="sourceLoading" class="muted">Загрузка…</p>
      <pre v-else class="code-preview mono">{{ viewedSource || '(пусто)' }}</pre>
      <template #footer>
        <BaseButton variant="secondary" @click="sourceModalOpen = false">Закрыть</BaseButton>
      </template>
    </BaseModal>
  </BaseCard>
</template>

<style scoped>
.table-card {
  overflow-x: auto;
}

.table-card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  padding: var(--space-l);
}

.table-card__header h2 {
  margin: 0;
}

.table-card__empty {
  padding: 0 var(--space-l) var(--space-l);
}

.filter-select {
  min-width: 180px;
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
</style>
