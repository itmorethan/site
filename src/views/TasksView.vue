<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { Task } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import { BaseButton, BaseCard, BaseInput, ConfirmModal, EmptyState, PaginationBar, StatusBadge } from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { useDeleteTask, useTasks } from '@/composables/useTasks'

const { banners, show, dismiss } = useBanners()

const searchDraft = ref('')
const page = ref(0)
const taskToDelete = ref<Task | null>(null)

const { value: search, flush: flushSearch } = useDebouncedRef(searchDraft, 350, () => {
  page.value = 0
})

const filter = computed(() => ({
  page: page.value,
  size: 15,
  search: search.value.trim() || undefined,
}))

const tasksQuery = useTasks(filter)
const deleteMutation = useDeleteTask()

const tasks = computed(() => tasksQuery.data.value?.content ?? [])
const totalElements = computed(() => tasksQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => tasksQuery.data.value?.totalPages ?? 0)
const loading = computed(() => tasksQuery.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)
const errorMessage = computed(() => {
  const err = tasksQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить задачи'
})

const deleteModalOpen = computed({
  get: () => taskToDelete.value !== null,
  set: (value: boolean) => {
    if (!value) taskToDelete.value = null
  },
})

function applySearch() {
  flushSearch()
}

async function confirmDelete() {
  if (!taskToDelete.value) return
  try {
    await deleteMutation.mutateAsync(taskToDelete.value.id)
    show('success', `Задача «${taskToDelete.value.name}» удалена`)
    taskToDelete.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить задачу')
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Банк задач</h1>
      <BaseButton variant="primary" :to="{ name: 'task-create' }">Создать задачу</BaseButton>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <form class="search-bar" @submit.prevent="applySearch">
      <BaseInput v-model="searchDraft" class="search-bar__input" type="search" placeholder="Поиск по названию задачи" />
      <BaseButton variant="primary" type="submit">Найти</BaseButton>
    </form>

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка задач…" />
    <EmptyState v-else-if="!tasks.length" title="Задач пока нет" description="Создайте первую задачу для контестов.">
      <template #actions>
        <BaseButton variant="primary" :to="{ name: 'task-create' }">Создать задачу</BaseButton>
      </template>
    </EmptyState>

    <template v-else>
      <BaseCard padding="none" class="table-card">
        <table>
          <thead>
            <tr>
              <th>Название</th>
              <th>Лимиты</th>
              <th>Автор</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="task in tasks" :key="task.id">
              <td>
                <RouterLink :to="{ name: 'task-edit', params: { taskId: task.id } }">
                  <strong>{{ task.name }}</strong>
                </RouterLink>
              </td>
              <td>
                <div class="row">
                  <StatusBadge tone="neutral" :label="`${task.timeLimit} мс`" />
                  <StatusBadge tone="neutral" :label="`${task.memoryLimit} МБ`" />
                </div>
              </td>
              <td class="muted">{{ task.author.name }}</td>
              <td>
                <div class="row actions">
                  <BaseButton size="sm" variant="secondary" :to="{ name: 'task-edit', params: { taskId: task.id } }">
                    Редактировать и тесты
                  </BaseButton>
                  <BaseButton size="sm" variant="danger" @click="taskToDelete = task">Удалить</BaseButton>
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

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить задачу?"
      :message="taskToDelete ? `Задача «${taskToDelete.name}» и её тесты будут удалены.` : undefined"
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.search-bar__input {
  flex: 1;
}

.table-card {
  overflow-x: auto;
}

.actions {
  justify-content: flex-end;
}
</style>
