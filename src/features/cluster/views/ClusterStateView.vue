<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDeleteRunnerServer, useRunnerServers } from '@/features/cluster/queries'
import type { RunnerServer } from '@/features/cluster/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { getErrorMessage } from '@/shared/utils/errors'
import {
  BaseButton,
  BaseCard,
  BaseInput,
  ConfirmModal,
  EmptyState,
  IconButton,
  PageHeader,
} from '@/shared/ui'

const { show, notifyError } = useNotifications()

const runnerServersQuery = useRunnerServers()
const deleteMutation = useDeleteRunnerServer()

const search = ref('')
const toDelete = ref<RunnerServer | null>(null)

const deleteModalOpen = computed({
  get: () => toDelete.value !== null,
  set: (value: boolean) => {
    if (!value) toDelete.value = null
  },
})

const runners = computed(() => runnerServersQuery.data.value ?? [])
const loading = computed(() => runnerServersQuery.isPending.value)
const refreshing = computed(() => runnerServersQuery.isFetching.value && !runnerServersQuery.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)

const errorMessage = computed(() => {
  const err = runnerServersQuery.error.value
  if (!err) return null
  return getErrorMessage(err, 'Не удалось загрузить список раннеров. Попробуйте ещё раз.')
})

const filteredRunners = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return runners.value
  return runners.value.filter(
    (runner) => runner.ip.toLowerCase().includes(query) || runner.id.toLowerCase().includes(query),
  )
})

function pluralRunners(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'раннер'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'раннера'
  return 'раннеров'
}

const countMeta = computed(() => {
  const total = runners.value.length
  const shown = filteredRunners.value.length
  if (search.value.trim() && shown !== total) {
    return `${shown} из ${total} ${pluralRunners(total)}`
  }
  return `${total} ${pluralRunners(total)}`
})

async function refresh() {
  await runnerServersQuery.refetch()
}

async function copyId(id: string) {
  try {
    await navigator.clipboard.writeText(id)
    show('info', 'Идентификатор скопирован')
  } catch {
    show('warning', 'Не удалось скопировать идентификатор')
  }
}

async function confirmDelete() {
  if (!toDelete.value) return
  const target = toDelete.value
  try {
    await deleteMutation.mutateAsync(target.id)
    show('success', `Запись раннера ${target.ip} удалена`)
    toDelete.value = null
  } catch (e) {
    notifyError(e, 'Не удалось удалить запись раннера. Попробуйте ещё раз.')
  }
}
</script>

<template>
  <div class="page">
    <PageHeader
      title="Состояние кластера"
      subtitle="Зарегистрированные серверы-раннеры проверки решений и удаление устаревших записей."
    >
      <template #actions>
        <BaseButton variant="secondary" icon="refresh" :loading="refreshing" @click="refresh">
          Обновить
        </BaseButton>
      </template>
    </PageHeader>

    <EmptyState
      v-if="errorMessage"
      tone="danger"
      title="Не удалось загрузить раннеры"
      :description="errorMessage"
    >
      <template #actions>
        <BaseButton variant="secondary" icon="refresh" :loading="refreshing" @click="refresh">
          Повторить
        </BaseButton>
      </template>
    </EmptyState>

    <BaseCard v-else-if="loading" title="Серверы-раннеры" padding="none">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>IP-адрес</th>
              <th>Идентификатор</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in 4" :key="n">
              <td><span class="skeleton sk-ip" /></td>
              <td><span class="skeleton sk-id" /></td>
              <td><span class="skeleton sk-action" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </BaseCard>

    <EmptyState
      v-else-if="!runners.length"
      icon="server"
      title="Раннеры не зарегистрированы"
      description="В базе пока нет записей о серверах-раннерах. Они появляются автоматически после регистрации воркеров проверки."
    >
      <template #actions>
        <BaseButton variant="secondary" icon="refresh" :loading="refreshing" @click="refresh">
          Обновить
        </BaseButton>
      </template>
    </EmptyState>

    <BaseCard v-else title="Серверы-раннеры" :meta="countMeta" padding="none">
      <template #actions>
        <BaseInput
          v-model="search"
          class="runner-search"
          type="search"
          size="sm"
          icon="search"
          placeholder="Поиск по IP или ID"
          aria-label="Поиск раннеров по IP-адресу или идентификатору"
        />
      </template>

      <EmptyState
        v-if="!filteredRunners.length"
        bare
        title="Раннеры не найдены"
        description="По текущему запросу нет совпадений. Проверьте IP-адрес или идентификатор."
      >
        <template #actions>
          <BaseButton variant="secondary" @click="search = ''">Сбросить поиск</BaseButton>
        </template>
      </EmptyState>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>IP-адрес</th>
              <th>Идентификатор</th>
              <th class="r">Действия</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="runner in filteredRunners" :key="runner.id">
              <td class="mono"><strong>{{ runner.ip }}</strong></td>
              <td>
                <div class="id-cell">
                  <span class="mono muted">{{ runner.id }}</span>
                  <IconButton
                    icon="copy"
                    size="sm"
                    label="Скопировать идентификатор"
                    @click="copyId(runner.id)"
                  />
                </div>
              </td>
              <td>
                <div class="row actions">
                  <BaseButton size="sm" variant="danger" icon="trash" @click="toDelete = runner">
                    Удалить
                  </BaseButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </BaseCard>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить запись раннера?"
      :message="
        toDelete
          ? `Запись о сервере ${toDelete.ip} (${toDelete.id}) будет удалена из базы. Существующие результаты проверок сохранят свои вердикты.`
          : undefined
      "
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.runner-search {
  width: 240px;
}

.id-cell {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
}

.actions {
  justify-content: flex-end;
}

.sk-ip {
  width: 110px;
}

.sk-id {
  width: 280px;
}

.sk-action {
  width: 84px;
  margin-left: auto;
}

@media (max-width: 720px) {
  .runner-search {
    width: 160px;
  }
}
</style>
