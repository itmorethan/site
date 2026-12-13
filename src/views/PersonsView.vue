<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/api/http'
import type { Person, Role } from '@/api/types'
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
  StatusBadge,
  type SelectOption,
} from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { useCompanies } from '@/composables/useCatalogs'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { useCreatePerson, useDeletePerson, useDismissPerson, usePersons, useUpdatePerson } from '@/composables/usePersons'
import { useSession } from '@/composables/useSession'
import { useTeams } from '@/composables/useTeams'
import { roleDisplayLabel } from '@/navigation'

const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const canManage = computed(() => ['HR', 'ADMIN'].includes(person.value?.role ?? ''))
const isAdmin = computed(() => person.value?.role === 'ADMIN')
const canViewAnalytics = computed(() => ['TEAM_LEAD', 'MANAGER', 'ADMIN'].includes(person.value?.role ?? ''))

const searchDraft = ref('')
const roleFilter = ref<Role | ''>('')
const companyFilter = ref('')
const teamFilter = ref('')
const page = ref(0)

const { value: search, flush: flushSearch } = useDebouncedRef(searchDraft, 350, () => {
  page.value = 0
})

const filter = computed(() => ({
  page: page.value,
  size: 20,
  search: search.value.trim() || undefined,
  role: roleFilter.value || undefined,
  companyId: companyFilter.value || undefined,
  teamId: teamFilter.value || undefined,
}))

const personsQuery = usePersons(filter)
const companiesQuery = useCompanies({ size: 100, sort: 'name', order: 'asc' })
const teamsQuery = useTeams({ size: 100 })

const createMutation = useCreatePerson()
const updateMutation = useUpdatePerson()
const dismissMutation = useDismissPerson()
const deleteMutation = useDeletePerson()

const persons = computed(() => personsQuery.data.value?.content ?? [])
const totalElements = computed(() => personsQuery.data.value?.totalElements ?? 0)
const totalPages = computed(() => personsQuery.data.value?.totalPages ?? 0)
const loading = computed(() => personsQuery.isPending.value)
const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)
const dismissing = computed(() => dismissMutation.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)
const errorMessage = computed(() => {
  const err = personsQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить сотрудников'
})

const roleOptions: SelectOption[] = [
  { value: 'CANDIDATE', label: roleDisplayLabel.CANDIDATE },
  { value: 'DEVELOPER', label: roleDisplayLabel.DEVELOPER },
  { value: 'TEAM_LEAD', label: roleDisplayLabel.TEAM_LEAD },
  { value: 'HR', label: roleDisplayLabel.HR },
  { value: 'MANAGER', label: roleDisplayLabel.MANAGER },
  { value: 'ADMIN', label: roleDisplayLabel.ADMIN },
]

const formRoleOptions = computed<SelectOption[]>(() =>
  isAdmin.value ? roleOptions : roleOptions.filter((r) => r.value !== 'ADMIN' && r.value !== 'CANDIDATE'),
)

const companyOptions = computed<SelectOption[]>(() =>
  (companiesQuery.data.value?.content ?? []).map((c) => ({ value: c.id, label: c.name })),
)

const allTeams = computed(() => teamsQuery.data.value?.content ?? [])
const teamOptions = computed<SelectOption[]>(() =>
  allTeams.value
    .filter((t) => !companyFilter.value || t.company.id === companyFilter.value)
    .map((t) => ({ value: t.id, label: companyFilter.value ? t.name : `${t.name} (${t.company.name})` })),
)

const formModalOpen = ref(false)
const editingPerson = ref<Person | null>(null)
const formName = ref('')
const formEmail = ref('')
const formRole = ref<Role>('DEVELOPER')
const formCompanyId = ref('')
const formTeamId = ref('')

const roleNeedsCompany = computed(() => ['HR', 'MANAGER', 'TEAM_LEAD', 'DEVELOPER'].includes(formRole.value))
const roleNeedsTeam = computed(() => ['TEAM_LEAD', 'DEVELOPER'].includes(formRole.value))

const formTeamOptions = computed<SelectOption[]>(() =>
  allTeams.value
    .filter((t) => !formCompanyId.value || t.company.id === formCompanyId.value)
    .map((t) => ({ value: t.id, label: t.name })),
)

watch(formRole, () => {
  if (!roleNeedsCompany.value) {
    formCompanyId.value = ''
    formTeamId.value = ''
  } else {
    if (!formCompanyId.value && person.value?.company?.id) {
      formCompanyId.value = person.value.company.id
    }
    if (!roleNeedsTeam.value) {
      formTeamId.value = ''
    }
  }
})

watch(companyFilter, (companyId) => {
  if (!teamFilter.value || !companyId) return
  const team = allTeams.value.find((t) => t.id === teamFilter.value)
  if (team && team.company.id !== companyId) {
    teamFilter.value = ''
  }
})

watch(formCompanyId, (companyId) => {
  if (!formTeamId.value || !companyId) return
  const team = allTeams.value.find((t) => t.id === formTeamId.value)
  if (team && team.company.id !== companyId) {
    formTeamId.value = ''
  }
})

const personToDismiss = ref<Person | null>(null)
const personToDelete = ref<Person | null>(null)

const dismissModalOpen = computed({
  get: () => personToDismiss.value !== null,
  set: (value: boolean) => {
    if (!value) personToDismiss.value = null
  },
})

const deleteModalOpen = computed({
  get: () => personToDelete.value !== null,
  set: (value: boolean) => {
    if (!value) personToDelete.value = null
  },
})

function applySearch() {
  flushSearch()
}

function openCreate() {
  editingPerson.value = null
  formName.value = ''
  formEmail.value = ''
  formRole.value = 'DEVELOPER'
  formCompanyId.value = person.value?.company?.id ?? ''
  formTeamId.value = ''
  formModalOpen.value = true
}

function openEdit(target: Person) {
  editingPerson.value = target
  formName.value = target.name
  formEmail.value = target.email
  formRole.value = target.role
  formCompanyId.value = target.company?.id ?? ''
  formTeamId.value = target.team?.id ?? ''
  formModalOpen.value = true
}

async function savePerson() {
  const companyId = roleNeedsCompany.value ? formCompanyId.value || null : null
  const teamId = roleNeedsTeam.value ? formTeamId.value || null : null

  try {
    if (editingPerson.value) {
      await updateMutation.mutateAsync({
        personId: editingPerson.value.id,
        body: {
          role: formRole.value,
          companyId,
          teamId,
        },
      })
      show('success', 'Данные сотрудника обновлены')
    } else {
      await createMutation.mutateAsync({
        name: formName.value.trim(),
        email: formEmail.value.trim(),
        role: formRole.value,
        companyId,
        teamId,
      })
      show('success', 'Сотрудник создан')
    }
    formModalOpen.value = false
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить сотрудника')
  }
}

async function confirmDismiss() {
  if (!personToDismiss.value) return
  try {
    await dismissMutation.mutateAsync(personToDismiss.value.id)
    show('success', `Сотрудник ${personToDismiss.value.name} уволен`)
    personToDismiss.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось уволить сотрудника')
  }
}

async function confirmDelete() {
  if (!personToDelete.value) return
  try {
    await deleteMutation.mutateAsync(personToDelete.value.id)
    show('success', `Пользователь ${personToDelete.value.name} удалён`)
    personToDelete.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить пользователя')
  }
}
</script>

<template>
  <div class="page page-wide">
    <div class="page-header">
      <h1>Сотрудники и пользователи</h1>
      <BaseButton v-if="canManage" variant="primary" @click="openCreate">Добавить сотрудника</BaseButton>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <form class="search-bar" @submit.prevent="applySearch">
      <BaseInput v-model="searchDraft" class="search-bar__input" type="search" placeholder="Поиск по имени или email" />
      <BaseButton variant="primary" type="submit">Найти</BaseButton>
    </form>

    <BaseCard padding="sm" class="filters-card">
      <div class="filters-grid">
        <BaseSelect
          v-model="roleFilter"
          label="Роль"
          placeholder="Все роли"
          :options="roleOptions"
          @update:model-value="page = 0"
        />
        <BaseSelect
          v-model="companyFilter"
          label="Компания"
          placeholder="Все компании"
          :options="companyOptions"
          @update:model-value="page = 0"
        />
        <BaseSelect
          v-model="teamFilter"
          label="Команда"
          placeholder="Все команды"
          :options="teamOptions"
          @update:model-value="page = 0"
        />
      </div>
    </BaseCard>

    <EmptyState v-if="errorMessage" tone="danger" title="Ошибка загрузки" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка списка сотрудников…" />
    <EmptyState v-else-if="!persons.length" title="Пользователи не найдены" />

    <template v-else>
      <BaseCard padding="none" class="table-card">
        <table>
          <thead>
            <tr>
              <th>Имя</th>
              <th>Email</th>
              <th>Роль</th>
              <th>Компания</th>
              <th>Команда</th>
              <th>GitHub</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in persons" :key="item.id">
              <td><strong>{{ item.name }}</strong></td>
              <td class="muted">{{ item.email }}</td>
              <td><StatusBadge tone="info" :label="roleDisplayLabel[item.role]" /></td>
              <td class="muted">{{ item.company?.name || '—' }}</td>
              <td class="muted">{{ item.team?.name || '—' }}</td>
              <td class="muted">{{ item.githubUsername || '—' }}</td>
              <td>
                <div class="row actions">
                  <BaseButton
                    v-if="canViewAnalytics && (item.role === 'DEVELOPER' || item.role === 'TEAM_LEAD')"
                    size="sm"
                    variant="secondary"
                    :to="{ name: 'person-analytics', params: { personId: item.id } }"
                  >
                    Аналитика
                  </BaseButton>
                  <template v-if="canManage">
                    <BaseButton size="sm" variant="secondary" @click="openEdit(item)">Изменить</BaseButton>
                    <BaseButton
                      v-if="item.role !== 'CANDIDATE' && item.role !== 'ADMIN' && item.id !== person?.id"
                      size="sm"
                      variant="danger"
                      @click="personToDismiss = item"
                    >
                      Уволить
                    </BaseButton>
                  </template>
                  <BaseButton
                    v-if="isAdmin && item.id !== person?.id"
                    size="sm"
                    variant="danger"
                    @click="personToDelete = item"
                  >
                    Удалить
                  </BaseButton>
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

    <BaseModal
      v-model:open="formModalOpen"
      :title="editingPerson ? `Редактировать: ${editingPerson.name}` : 'Новый сотрудник'"
      size="sm"
    >
      <form id="person-form" class="stack" @submit.prevent="savePerson">
        <template v-if="!editingPerson">
          <BaseInput v-model="formName" label="Имя и фамилия" required />
          <BaseInput v-model="formEmail" label="Электронная почта" type="email" required />
        </template>
        <BaseSelect v-model="formRole" label="Роль" :options="formRoleOptions" required />
        <BaseSelect
          v-if="roleNeedsCompany"
          v-model="formCompanyId"
          label="Компания"
          :placeholder="isAdmin ? 'Выберите компанию' : 'По умолчанию (ваша компания)'"
          :options="companyOptions"
          :required="isAdmin"
        />
        <BaseSelect
          v-if="roleNeedsTeam"
          v-model="formTeamId"
          label="Команда"
          placeholder="Не выбрана"
          :options="formTeamOptions"
        />
        <p v-if="!roleNeedsCompany" class="muted">Для этой роли привязка к компании и команде не требуется.</p>
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="saving" @click="formModalOpen = false">Отмена</BaseButton>
        <BaseButton variant="primary" type="submit" form="person-form" :loading="saving">Сохранить</BaseButton>
      </template>
    </BaseModal>

    <ConfirmModal
      v-model:open="dismissModalOpen"
      title="Уволить сотрудника?"
      :message="personToDismiss ? `${personToDismiss.name} будет исключён из команды и переведён в статус кандидата.` : undefined"
      confirm-label="Уволить"
      danger
      :loading="dismissing"
      @confirm="confirmDismiss"
    />

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить пользователя?"
      :message="personToDelete ? `Учётная запись ${personToDelete.name} будет удалена безвозвратно.` : undefined"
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

.filters-card {
  margin-bottom: var(--space-l);
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-m);
}

.table-card {
  overflow-x: auto;
}

.actions {
  justify-content: flex-end;
}

@media (max-width: 780px) {
  .filters-grid {
    grid-template-columns: 1fr;
  }
}
</style>
