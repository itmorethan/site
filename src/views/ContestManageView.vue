<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import type { SubmissionStatus } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import {
  BaseButton,
  BaseCard,
  BaseInput,
  BaseModal,
  BaseSelect,
  EmptyState,
  StatusBadge,
  type SelectOption,
} from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import {
  useAddTaskToContest,
  useContest,
  useContestTasks,
  useCreateContest,
  useRemoveTaskFromContest,
  useUpdateContest,
} from '@/composables/useContests'
import { useSubmissions, useSubmissionSource } from '@/composables/useSubmissions'
import { useTasks } from '@/composables/useTasks'
import {
  formatDateTime,
  submissionStatusLabel,
  submissionStatusTone,
  submissionVerdictLabel,
  submissionVerdictTone,
} from '@/utils/format'

const { contestId = undefined } = defineProps<{ contestId?: string }>()

const router = useRouter()
const { banners, show, dismiss } = useBanners()
const isEdit = computed(() => Boolean(contestId))

const contestQuery = useContest(() => contestId ?? '')
const contestTasksQuery = useContestTasks(() => contestId ?? '')
const allTasksQuery = useTasks({ size: 100 })

const createMutation = useCreateContest()
const updateMutation = useUpdateContest(() => contestId ?? '')
const addTaskMutation = useAddTaskToContest(() => contestId ?? '')
const removeTaskMutation = useRemoveTaskFromContest(() => contestId ?? '')

function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function parseMinutes(iso: string): number {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso)
  if (!match) return 90
  return Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0) || 90
}

const name = ref('')
const scheduledTimeLocal = ref(toLocalInput(new Date(Date.now() + 3600_000).toISOString()))
const durationMinutes = ref<number | string>(90)
const touched = ref(false)

watch(
  () => contestQuery.data.value,
  (contest) => {
    if (!contest) return
    name.value = contest.name
    scheduledTimeLocal.value = toLocalInput(contest.scheduledTime)
    durationMinutes.value = parseMinutes(contest.duration)
  },
  { immediate: true },
)

const contestTasks = computed(() => contestTasksQuery.data.value ?? [])
const attachedIds = computed(() => new Set(contestTasks.value.map((t) => t.id)))
const availableTaskOptions = computed<SelectOption[]>(() =>
  (allTasksQuery.data.value?.content ?? [])
    .filter((t) => !attachedIds.value.has(t.id))
    .map((t) => ({ value: t.id, label: t.name })),
)

const selectedTaskId = ref('')
const maxAttempts = ref<number | string>(5)

const statusFilter = ref<SubmissionStatus | ''>('')
const taskFilter = ref('')
const viewedSubmissionId = ref<string | null>(null)

const submissionsFilter = computed(() => ({
  contestId: contestId ?? undefined,
  taskId: taskFilter.value || undefined,
  status: statusFilter.value || undefined,
  size: 30,
}))

const submissionsQuery = useSubmissions(submissionsFilter, () => isEdit.value)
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

const taskFilterOptions = computed<SelectOption[]>(() =>
  contestTasks.value.map((t) => ({ value: t.id, label: t.name })),
)

const statusFilterOptions: SelectOption[] = [
  { value: 'QUEUED', label: submissionStatusLabel.QUEUED },
  { value: 'RUNNING', label: submissionStatusLabel.RUNNING },
  { value: 'FINISHED', label: submissionStatusLabel.FINISHED },
  { value: 'FAILED', label: submissionStatusLabel.FAILED },
]

const loading = computed(() => isEdit.value && contestQuery.isPending.value)
const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)
const addingTask = computed(() => addTaskMutation.isPending.value)

const nameError = computed(() => (!name.value.trim() ? 'Введите название контеста' : null))
const durationError = computed(() => (Number(durationMinutes.value) > 0 ? null : 'Укажите длительность в минутах'))

async function saveContest() {
  touched.value = true
  if (nameError.value || durationError.value || !scheduledTimeLocal.value) return

  const payload = {
    name: name.value.trim(),
    scheduledTime: new Date(scheduledTimeLocal.value).toISOString(),
    duration: `PT${Number(durationMinutes.value)}M`,
  }

  try {
    if (isEdit.value) {
      await updateMutation.mutateAsync(payload)
      show('success', 'Контест обновлён')
    } else {
      const created = await createMutation.mutateAsync(payload)
      await router.replace({ name: 'contest-manage', params: { contestId: created.id } })
    }
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить контест')
  }
}

async function addTask() {
  if (!selectedTaskId.value) return
  try {
    await addTaskMutation.mutateAsync({
      taskId: selectedTaskId.value,
      maxAttempts: Math.max(1, Number(maxAttempts.value) || 1),
    })
    selectedTaskId.value = ''
    show('success', 'Задача добавлена в контест')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось добавить задачу')
  }
}

async function removeTask(taskId: string) {
  try {
    await removeTaskMutation.mutateAsync(taskId)
    show('success', 'Задача убрана из контеста')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось убрать задачу')
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <RouterLink :to="{ name: 'contests' }">← Все контесты</RouterLink>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <EmptyState v-if="loading" title="Загрузка контеста…" />

    <div v-else class="stack">
      <BaseCard padding="lg">
        <h1>{{ isEdit ? 'Управление контестом' : 'Новый контест' }}</h1>

        <form class="stack" novalidate @submit.prevent="saveContest">
          <BaseInput
            v-model="name"
            label="Название контеста"
            placeholder="Backend Screening Contest"
            :error="touched ? nameError : null"
            required
          />

          <div class="form-grid">
            <BaseInput
              v-model="scheduledTimeLocal"
              label="Дата и время начала"
              type="datetime-local"
              required
            />
            <BaseInput
              v-model="durationMinutes"
              label="Длительность, мин"
              type="number"
              min="1"
              :error="touched ? durationError : null"
              required
            />
          </div>

          <div class="row">
            <BaseButton variant="primary" type="submit" :loading="saving">
              {{ isEdit ? 'Сохранить изменения' : 'Создать и добавить задачи' }}
            </BaseButton>
            <BaseButton v-if="isEdit" variant="secondary" :to="{ name: 'contest-solve', params: { contestId } }">
              Открыть как участник
            </BaseButton>
          </div>
        </form>
      </BaseCard>

      <BaseCard v-if="isEdit" padding="lg" class="stack">
        <h2>Задачи контеста ({{ contestTasks.length }})</h2>

        <form class="add-task-row" @submit.prevent="addTask">
          <BaseSelect
            v-model="selectedTaskId"
            class="add-task-row__select"
            label="Задача из банка"
            placeholder="Выберите задачу"
            :options="availableTaskOptions"
          />
          <BaseInput v-model="maxAttempts" class="add-task-row__attempts" label="Макс. попыток" type="number" min="1" />
          <BaseButton variant="primary" type="submit" :loading="addingTask" :disabled="!selectedTaskId">
            Добавить
          </BaseButton>
        </form>

        <p v-if="!contestTasks.length" class="muted">В контесте пока нет задач.</p>

        <div v-else class="stack-sm">
          <div v-for="task in contestTasks" :key="task.id" class="task-row">
            <div>
              <RouterLink :to="{ name: 'task-edit', params: { taskId: task.id } }">
                <strong>{{ task.name }}</strong>
              </RouterLink>
              <div class="muted">Время: {{ task.timeLimit }} мс · Память: {{ task.memoryLimit }} МБ</div>
            </div>
            <BaseButton size="sm" variant="danger" @click="removeTask(task.id)">Убрать</BaseButton>
          </div>
        </div>
      </BaseCard>

      <BaseCard v-if="isEdit" padding="none" class="table-card">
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
              <th>Попытка</th>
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
      </BaseCard>
    </div>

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

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.add-task-row {
  display: flex;
  align-items: flex-end;
  gap: var(--space-s);
  flex-wrap: wrap;
}

.add-task-row__select {
  flex: 1;
  min-width: 240px;
}

.add-task-row__attempts {
  width: 130px;
}

.task-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  padding: var(--space-s) 0;
  border-bottom: 1px solid var(--color-border);
}

.task-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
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

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
