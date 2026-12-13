<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/api/http'
import type { Team } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import {
  BaseButton,
  BaseCard,
  BaseInput,
  BaseModal,
  BaseSelect,
  ConfirmModal,
  EmptyState,
  PaginationBar,
  type SelectOption,
} from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { useCompanies } from '@/composables/useCatalogs'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { usePersons } from '@/composables/usePersons'
import { useSession } from '@/composables/useSession'
import { useCreateTeam, useDeleteTeam, useTeams, useUpdateTeam } from '@/composables/useTeams'

const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const canManage = computed(() => ['HR', 'ADMIN'].includes(person.value?.role ?? ''))
const isAdmin = computed(() => person.value?.role === 'ADMIN')

const nameDraft = ref('')
const companyFilter = ref('')
const page = ref(0)

const { value: nameSearch, flush: flushNameSearch } = useDebouncedRef(nameDraft, 350, () => {
  page.value = 0
})

const filter = computed(() => ({
  page: page.value,
  size: 15,
  name: nameSearch.value.trim() || undefined,
  companyId: companyFilter.value || undefined,
}))

const teamsQuery = useTeams(filter)
const companiesQuery = useCompanies({ size: 100, sort: 'name', order: 'asc' })
const teamleadsQuery = usePersons({ size: 100, role: 'TEAM_LEAD' }, canManage)

const createMutation = useCreateTeam()
const updateMutation = useUpdateTeam()
const deleteMutation = useDeleteTeam()

const teams = computed(() => teamsQuery.data.value?.content ?? [])
const totalElements = computed(() => teamsQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => teamsQuery.data.value?.totalPages ?? 0)
const loading = computed(() => teamsQuery.isPending.value)
const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)
const errorMessage = computed(() => {
  const err = teamsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить команды'
})

const companyOptions = computed<SelectOption[]>(() =>
  (companiesQuery.data.value?.content ?? []).map((c) => ({ value: c.id, label: c.name })),
)

const allTeamleads = computed(() => teamleadsQuery.data.value?.content ?? [])
const teamleadOptions = computed<SelectOption[]>(() =>
  allTeamleads.value
    .filter((p) => !formCompanyId.value || p.company?.id === formCompanyId.value)
    .map((p) => ({ value: p.id, label: `${p.name} (${p.email})` })),
)

const modalOpen = ref(false)
const editingTeam = ref<Team | null>(null)
const formName = ref('')
const formCompanyId = ref('')
const formTeamleadId = ref('')
const teamToDelete = ref<Team | null>(null)

watch(formCompanyId, (companyId) => {
  if (!formTeamleadId.value || !companyId) return
  const lead = allTeamleads.value.find((p) => p.id === formTeamleadId.value)
  if (lead && lead.company?.id !== companyId) {
    formTeamleadId.value = ''
  }
})

const deleteModalOpen = computed({
  get: () => teamToDelete.value !== null,
  set: (value: boolean) => {
    if (!value) teamToDelete.value = null
  },
})

function applySearch() {
  flushNameSearch()
}

function openCreate() {
  editingTeam.value = null
  formName.value = ''
  formCompanyId.value = person.value?.company?.id ?? ''
  formTeamleadId.value = ''
  modalOpen.value = true
}

function openEdit(team: Team) {
  editingTeam.value = team
  formName.value = team.name
  formCompanyId.value = team.company.id
  formTeamleadId.value = team.teamlead.id
  modalOpen.value = true
}

async function saveTeam() {
  if (!formName.value.trim()) return
  const body = {
    name: formName.value.trim(),
    companyId: formCompanyId.value || null,
    teamleadId: formTeamleadId.value || null,
  }
  try {
    if (editingTeam.value) {
      await updateMutation.mutateAsync({ teamId: editingTeam.value.id, body })
      show('success', 'Команда обновлена')
    } else {
      await createMutation.mutateAsync(body)
      show('success', 'Команда создана')
    }
    modalOpen.value = false
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить команду')
  }
}

async function confirmDelete() {
  if (!teamToDelete.value) return
  try {
    await deleteMutation.mutateAsync(teamToDelete.value.id)
    show('success', `Команда «${teamToDelete.value.name}» удалена`)
    teamToDelete.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить команду')
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Команды</h1>
      <BaseButton v-if="canManage" variant="primary" @click="openCreate">Создать команду</BaseButton>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <form class="search-bar" @submit.prevent="applySearch">
      <BaseInput v-model="nameDraft" class="search-bar__input" type="search" placeholder="Поиск по названию команды" />
      <BaseSelect
        v-model="companyFilter"
        class="company-filter"
        placeholder="Все компании"
        :options="companyOptions"
        @update:model-value="page = 0"
      />
      <BaseButton variant="primary" type="submit">Найти</BaseButton>
    </form>

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка команд…" />
    <EmptyState v-else-if="!teams.length" title="Команд пока нет" />

    <div v-else class="stack">
      <BaseCard v-for="team in teams" :key="team.id" tag="article" interactive class="team-card">
        <div class="team-card__top">
          <div>
            <RouterLink class="team-card__title" :to="{ name: 'team-detail', params: { teamId: team.id } }">
              {{ team.name }}
            </RouterLink>
            <div class="muted">{{ team.company.name }} · Тимлид: {{ team.teamlead.name }}</div>
          </div>
          <div class="row">
            <BaseButton size="sm" variant="primary" :to="{ name: 'team-detail', params: { teamId: team.id } }">
              Открыть
            </BaseButton>
            <template v-if="canManage">
              <BaseButton size="sm" variant="secondary" @click="openEdit(team)">Изменить</BaseButton>
              <BaseButton size="sm" variant="danger" @click="teamToDelete = team">Удалить</BaseButton>
            </template>
          </div>
        </div>
      </BaseCard>

      <PaginationBar
        :page="page"
        :total-pages="totalPages"
        :total-elements="totalElements"
        @update:page="page = $event"
      />
    </div>

    <BaseModal v-model:open="modalOpen" :title="editingTeam ? 'Редактировать команду' : 'Новая команда'" size="sm">
      <form id="team-form" class="stack" @submit.prevent="saveTeam">
        <BaseInput v-model="formName" label="Название команды" placeholder="Core Platform" required />
        <BaseSelect
          v-if="isAdmin"
          v-model="formCompanyId"
          label="Компания"
          placeholder="Выберите компанию"
          :options="companyOptions"
          required
        />
        <BaseSelect
          v-model="formTeamleadId"
          label="Тимлид"
          placeholder="Выберите тимлида"
          :options="teamleadOptions"
        />
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="saving" @click="modalOpen = false">Отмена</BaseButton>
        <BaseButton variant="primary" type="submit" form="team-form" :loading="saving">Сохранить</BaseButton>
      </template>
    </BaseModal>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить команду?"
      :message="teamToDelete ? `Команда «${teamToDelete.name}» будет удалена.` : undefined"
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
  min-width: 220px;
}

.company-filter {
  min-width: 200px;
}

.team-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.team-card__title {
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--color-primary);
}
</style>
