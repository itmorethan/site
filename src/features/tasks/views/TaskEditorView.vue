<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/shared/api/http'
import type { TestCase } from '@/features/tasks/types'
import {
  BackLink,
  BaseButton,
  BaseCard,
  BaseInput,
  BaseModal,
  BaseTextarea,
  ConfirmModal,
  EmptyState,
  StatusBadge,
} from '@/shared/ui'
import { useNotifications } from '@/shared/composables/useNotifications'
import {
  useCreateTask,
  useCreateTaskTest,
  useDeleteTaskTest,
  useReplaceTaskTestsZip,
  useTask,
  useTaskTestsList,
  useUpdateTask,
  useUpdateTaskTest,
} from '@/features/tasks/queries'

const { taskId = undefined } = defineProps<{ taskId?: string }>()

const router = useRouter()
const { show } = useNotifications()
const isEdit = computed(() => Boolean(taskId))

const taskQuery = useTask(() => taskId ?? '')
const testsQuery = useTaskTestsList(() => taskId ?? '')

const createTaskMutation = useCreateTask()
const updateTaskMutation = useUpdateTask(() => taskId ?? '')
const createTestMutation = useCreateTaskTest(() => taskId ?? '')
const updateTestMutation = useUpdateTaskTest(() => taskId ?? '')
const deleteTestMutation = useDeleteTaskTest(() => taskId ?? '')
const replaceZipMutation = useReplaceTaskTestsZip(() => taskId ?? '')

const name = ref('')
const description = ref('')
const timeLimit = ref<number | string>(1000)
const memoryLimit = ref<number | string>(256)
const touched = ref(false)

watch(
  () => taskId,
  () => {
    touched.value = false
    if (!taskId) {
      name.value = ''
      description.value = ''
      timeLimit.value = 1000
      memoryLimit.value = 256
    }
  },
)

watch(
  () => taskQuery.data.value,
  (task) => {
    if (!task) return
    name.value = task.name
    description.value = task.description ?? ''
    timeLimit.value = task.timeLimit
    memoryLimit.value = task.memoryLimit
  },
  { immediate: true },
)

const tests = computed(() => testsQuery.data.value ?? [])
const loading = computed(() => isEdit.value && taskQuery.isPending.value)
const savingTask = computed(() => createTaskMutation.isPending.value || updateTaskMutation.isPending.value)
const uploadingZip = computed(() => replaceZipMutation.isPending.value)
const savingTest = computed(() => createTestMutation.isPending.value || updateTestMutation.isPending.value)
const deletingTest = computed(() => deleteTestMutation.isPending.value)

const nameError = computed(() => {
  const val = name.value.trim()
  if (!val) return 'Введите название задачи'
  if (val.length > 255) return 'Название не должно превышать 255 символов'
  return null
})

const timeLimitError = computed(() => (Number(timeLimit.value) > 0 ? null : 'Лимит времени должен быть больше 0'))
const memoryLimitError = computed(() => (Number(memoryLimit.value) > 0 ? null : 'Лимит памяти должен быть больше 0'))

// Test case modal state
const testModalOpen = ref(false)
const editingTest = ref<TestCase | null>(null)
const testInput = ref('')
const testOutput = ref('')
const testHidden = ref(true)
const testToDelete = ref<TestCase | null>(null)

const deleteTestModalOpen = computed({
  get: () => testToDelete.value !== null,
  set: (value: boolean) => {
    if (!value) testToDelete.value = null
  },
})

async function saveTask() {
  touched.value = true
  if (nameError.value || timeLimitError.value || memoryLimitError.value) return

  const payload = {
    name: name.value.trim(),
    description: description.value.trim() || null,
    timeLimit: Number(timeLimit.value),
    memoryLimit: Number(memoryLimit.value),
  }

  try {
    if (isEdit.value) {
      await updateTaskMutation.mutateAsync(payload)
      show('success', 'Задача сохранена')
    } else {
      const created = await createTaskMutation.mutateAsync(payload)
      await router.replace({ name: 'task-edit', params: { taskId: created.id } })
    }
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить задачу')
  }
}

function openCreateTest() {
  editingTest.value = null
  testInput.value = ''
  testOutput.value = ''
  testHidden.value = true
  testModalOpen.value = true
}

function openEditTest(test: TestCase) {
  editingTest.value = test
  testInput.value = test.input
  testOutput.value = test.output
  testHidden.value = test.hidden
  testModalOpen.value = true
}

async function saveTest() {
  const payload = { input: testInput.value, output: testOutput.value, hidden: testHidden.value }
  try {
    if (editingTest.value) {
      await updateTestMutation.mutateAsync({ testId: editingTest.value.id, body: payload })
      show('success', 'Тест обновлён')
    } else {
      await createTestMutation.mutateAsync(payload)
      show('success', 'Тест добавлен')
    }
    testModalOpen.value = false
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить тест')
  }
}

async function confirmDeleteTest() {
  if (!testToDelete.value) return
  try {
    await deleteTestMutation.mutateAsync(testToDelete.value.id)
    testToDelete.value = null
    show('success', 'Тест удалён')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить тест')
  }
}

async function onZipUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const result = await replaceZipMutation.mutateAsync(file)
    show('success', `Тесты заменены из архива (загружено: ${result.length})`)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось загрузить ZIP-архив с тестами')
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <BackLink :to="{ name: 'tasks' }">Банк задач</BackLink>
    </div>


    <EmptyState v-if="loading" title="Загрузка задачи…" />

    <div v-else class="stack">
      <BaseCard padding="lg">
        <h1>{{ isEdit ? 'Редактирование задачи' : 'Новая задача' }}</h1>

        <form class="stack" novalidate @submit.prevent="saveTask">
          <BaseInput
            v-model="name"
            label="Название задачи"
            placeholder="Two Sum"
            :error="touched ? nameError : null"
            required
          />

          <div class="form-grid">
            <BaseInput
              v-model="timeLimit"
              label="Лимит времени, мс"
              type="number"
              min="1"
              :error="touched ? timeLimitError : null"
              required
            />
            <BaseInput
              v-model="memoryLimit"
              label="Лимит памяти, МБ"
              type="number"
              min="1"
              :error="touched ? memoryLimitError : null"
              required
            />
          </div>

          <BaseTextarea
            v-model="description"
            label="Условие задачи"
            placeholder="Опишите условие, формат входных и выходных данных"
            :rows="8"
          />

          <div class="row">
            <BaseButton variant="primary" type="submit" :loading="savingTask">
              {{ isEdit ? 'Сохранить задачу' : 'Создать и перейти к тестам' }}
            </BaseButton>
            <BaseButton variant="secondary" :to="{ name: 'tasks' }">Отмена</BaseButton>
          </div>
        </form>
      </BaseCard>

      <BaseCard v-if="isEdit" padding="lg" class="stack">
        <div class="tests-header">
          <div>
            <h2>Тесты задачи ({{ tests.length }})</h2>
            <p class="muted">Открытые тесты видны кандидатам как примеры, скрытые используются при проверке.</p>
          </div>
          <div class="row">
            <label class="zip-upload">
              <input type="file" accept=".zip,application/zip" hidden @change="onZipUpload" />
              <span class="btn-like">{{ uploadingZip ? 'Загрузка ZIP…' : 'Заменить из ZIP' }}</span>
            </label>
            <BaseButton size="sm" variant="primary" @click="openCreateTest">Добавить тест</BaseButton>
          </div>
        </div>

        <p v-if="!tests.length" class="muted">Тестов пока нет. Добавьте вручную или загрузите ZIP-архив.</p>

        <div v-else class="stack-sm">
          <div v-for="(test, idx) in tests" :key="test.id" class="test-card">
            <div class="test-card__top">
              <div class="row">
                <strong>Тест #{{ idx + 1 }}</strong>
                <StatusBadge :tone="test.hidden ? 'neutral' : 'info'" :label="test.hidden ? 'Скрытый' : 'Открытый'" />
              </div>
              <div class="row">
                <BaseButton size="sm" variant="secondary" @click="openEditTest(test)">Изменить</BaseButton>
                <BaseButton size="sm" variant="danger" @click="testToDelete = test">Удалить</BaseButton>
              </div>
            </div>
            <div class="test-pair">
              <div>
                <div class="test-label">Ввод</div>
                <pre class="test-pre mono">{{ test.input || '(пусто)' }}</pre>
              </div>
              <div>
                <div class="test-label">Вывод</div>
                <pre class="test-pre mono">{{ test.output || '(пусто)' }}</pre>
              </div>
            </div>
          </div>
        </div>
      </BaseCard>
    </div>

    <BaseModal v-model:open="testModalOpen" :title="editingTest ? 'Редактировать тест' : 'Новый тест'" size="md">
      <form id="test-case-form" class="stack" @submit.prevent="saveTest">
        <BaseTextarea v-model="testInput" label="Входные данные (stdin)" :rows="4" mono />
        <BaseTextarea v-model="testOutput" label="Ожидаемый вывод (stdout)" :rows="4" mono />
        <label class="checkbox-row">
          <input v-model="testHidden" type="checkbox" />
          <span>Скрытый тест (не показывать кандидату в условии)</span>
        </label>
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="savingTest" @click="testModalOpen = false">Отмена</BaseButton>
        <BaseButton variant="primary" type="submit" form="test-case-form" :loading="savingTest">Сохранить</BaseButton>
      </template>
    </BaseModal>

    <ConfirmModal
      v-model:open="deleteTestModalOpen"
      title="Удалить тест?"
      message="Тест будет удалён из задачи."
      confirm-label="Удалить"
      danger
      :loading="deletingTest"
      @confirm="confirmDeleteTest"
    />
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

.tests-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.tests-header h2 {
  margin: 0 0 2px;
}

.zip-upload {
  cursor: pointer;
}

.btn-like {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 12px;
  font-size: var(--font-size-s);
  font-weight: 500;
  border-radius: var(--radius-s);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
}

.btn-like:hover {
  background: var(--color-surface-subtle);
}

.test-card {
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
}

.test-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  margin-bottom: var(--space-s);
}

.test-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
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

.checkbox-row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
  cursor: pointer;
}

@media (max-width: 640px) {
  .form-grid,
  .test-pair {
    grid-template-columns: 1fr;
  }
}
</style>
