<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAddTaskToContest, useRemoveTaskFromContest } from '@/features/contests/queries'
import { useTasks } from '@/features/tasks/queries'
import type { Task } from '@/features/tasks/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput, BaseSelect, type SelectOption } from '@/shared/ui'

const { contestId, contestTasks } = defineProps<{
  contestId: string
  contestTasks: Task[]
}>()

const { show, notifyError } = useNotifications()
const allTasksQuery = useTasks({ size: 100 })
const addTaskMutation = useAddTaskToContest(() => contestId)
const removeTaskMutation = useRemoveTaskFromContest(() => contestId)

const selectedTaskId = ref('')
const taskMaxAttempts = ref<number | string>(5)
const adding = computed(() => addTaskMutation.isPending.value)

const attachedIds = computed(() => new Set(contestTasks.map((t) => t.id)))
const availableTaskOptions = computed<SelectOption[]>(() =>
  (allTasksQuery.data.value?.content ?? [])
    .filter((t) => !attachedIds.value.has(t.id))
    .map((t) => ({ value: t.id, label: t.name })),
)

async function addTask() {
  if (!selectedTaskId.value) return
  try {
    await addTaskMutation.mutateAsync({
      taskId: selectedTaskId.value,
      maxAttempts: Math.max(1, Number(taskMaxAttempts.value) || 1),
    })
    selectedTaskId.value = ''
    show('success', 'Задача добавлена в контест')
  } catch (e) {
    notifyError(e, 'Не удалось добавить задачу')
  }
}

async function removeTask(taskId: string) {
  try {
    await removeTaskMutation.mutateAsync(taskId)
    show('success', 'Задача убрана из контеста')
  } catch (e) {
    notifyError(e, 'Не удалось убрать задачу')
  }
}
</script>

<template>
  <BaseCard padding="lg" class="stack">
    <h2>Задачи контеста ({{ contestTasks.length }})</h2>

    <form class="add-task-row" @submit.prevent="addTask">
      <BaseSelect
        v-model="selectedTaskId"
        class="add-task-row__select"
        label="Задача из банка"
        placeholder="Выберите задачу"
        :options="availableTaskOptions"
      />
      <BaseInput
        v-model="taskMaxAttempts"
        class="add-task-row__attempts"
        label="Макс. посылок"
        type="number"
        min="1"
      />
      <BaseButton variant="primary" type="submit" :loading="adding" :disabled="!selectedTaskId">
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
</template>

<style scoped>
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
  width: 150px;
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
</style>
