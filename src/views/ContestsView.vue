<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { Contest } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import { BaseButton, BaseCard, BaseSelect, ConfirmModal, EmptyState, PaginationBar, StatusBadge, type SelectOption } from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { useCompanies } from '@/composables/useCatalogs'
import { useContests, useDeleteContest } from '@/composables/useContests'
import { useSession } from '@/composables/useSession'
import { formatIsoDuration } from '@/utils/format'

const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const canManage = computed(() => ['TEAM_LEAD', 'ADMIN'].includes(person.value?.role ?? ''))
const isAdmin = computed(() => person.value?.role === 'ADMIN')

const page = ref(0)
const companyId = ref('')
const filter = computed(() => ({
  page: page.value,
  size: 12,
  companyId: isAdmin.value && companyId.value ? companyId.value : undefined,
}))
const contestsQuery = useContests(filter)
const companiesQuery = useCompanies({ size: 100, sort: 'name', order: 'asc' })
const deleteMutation = useDeleteContest()

const companyOptions = computed<SelectOption[]>(() =>
  (companiesQuery.data.value?.content ?? []).map((c) => ({ value: c.id, label: c.name })),
)

const contestToDelete = ref<Contest | null>(null)
const deleteModalOpen = computed({
  get: () => contestToDelete.value !== null,
  set: (value: boolean) => {
    if (!value) contestToDelete.value = null
  },
})

const contests = computed(() => contestsQuery.data.value?.content ?? [])
const totalElements = computed(() => contestsQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => contestsQuery.data.value?.totalPages ?? 0)
const loading = computed(() => contestsQuery.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)
const errorMessage = computed(() => {
  const err = contestsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить контесты'
})

async function confirmDelete() {
  if (!contestToDelete.value) return
  try {
    await deleteMutation.mutateAsync(contestToDelete.value.id)
    show('success', `Контест «${contestToDelete.value.name}» удалён`)
    contestToDelete.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить контест')
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Контесты</h1>
      <div class="row">
        <BaseSelect
          v-if="isAdmin"
          v-model="companyId"
          class="company-filter"
          placeholder="Все компании"
          :options="companyOptions"
          @update:model-value="page = 0"
        />
        <BaseButton v-if="canManage" variant="primary" :to="{ name: 'contest-create' }">Создать контест</BaseButton>
      </div>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка контестов…" />
    <EmptyState v-else-if="!contests.length" title="Контестов пока нет" description="Доступные тестовые контесты появятся здесь.">
      <template v-if="canManage" #actions>
        <BaseButton variant="primary" :to="{ name: 'contest-create' }">Создать контест</BaseButton>
      </template>
    </EmptyState>

    <div v-else class="stack">
      <BaseCard v-for="contest in contests" :key="contest.id" tag="article" interactive class="contest-card">
        <div class="contest-card__top">
          <div>
            <RouterLink class="contest-card__title" :to="{ name: 'contest-solve', params: { contestId: contest.id } }">
              {{ contest.name }}
            </RouterLink>
            <div class="muted">
              Длительность попытки: {{ formatIsoDuration(contest.duration) }} · Лимит попыток: {{ contest.maxAttempts }}
            </div>
          </div>
          <StatusBadge tone="info" :label="formatIsoDuration(contest.duration)" />
        </div>

        <div class="row">
          <BaseButton size="sm" variant="primary" :to="{ name: 'contest-solve', params: { contestId: contest.id } }">
            Открыть контест
          </BaseButton>
          <template v-if="canManage">
            <BaseButton size="sm" variant="secondary" :to="{ name: 'contest-manage', params: { contestId: contest.id } }">
              Управлять
            </BaseButton>
            <BaseButton size="sm" variant="danger" @click="contestToDelete = contest">Удалить</BaseButton>
          </template>
        </div>
      </BaseCard>

      <PaginationBar
        :page="page"
        :total-pages="totalPages"
        :total-elements="totalElements"
        @update:page="page = $event"
      />
    </div>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить контест?"
      :message="contestToDelete ? `Контест «${contestToDelete.name}» будет удалён.` : undefined"
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.contest-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.contest-card__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.contest-card__title {
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--color-primary);
}

.company-filter {
  min-width: 220px;
}
</style>
