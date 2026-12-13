<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { Role } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import { BaseButton, BaseCard, BaseSelect, EmptyState, StatusBadge, type SelectOption } from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { usePersons } from '@/composables/usePersons'
import { useSession } from '@/composables/useSession'
import { useAddTeamMember, useRemoveTeamMember, useTeam, useTeamMembers } from '@/composables/useTeams'
import { roleDisplayLabel } from '@/navigation'

const { teamId } = defineProps<{ teamId: string }>()

const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const canViewMembers = computed(() => ['HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'].includes(person.value?.role ?? ''))
const canManageMembers = computed(() => ['HR', 'ADMIN'].includes(person.value?.role ?? ''))
const canViewAnalytics = computed(() => ['TEAM_LEAD', 'MANAGER', 'ADMIN'].includes(person.value?.role ?? ''))

const roleFilter = ref<Role | ''>('')
const selectedPersonId = ref('')

const teamQuery = useTeam(() => teamId)
const membersQuery = useTeamMembers(() => teamId, roleFilter, canViewMembers)
const candidatesQuery = usePersons({ size: 100 }, canManageMembers)

const addMutation = useAddTeamMember(() => teamId)
const removeMutation = useRemoveTeamMember(() => teamId)

const team = computed(() => teamQuery.data.value ?? null)
const members = computed(() => membersQuery.data.value ?? [])
const loading = computed(() => teamQuery.isPending.value)
const adding = computed(() => addMutation.isPending.value)
const errorMessage = computed(() => {
  const err = teamQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить команду'
})

const memberIds = computed(() => new Set(members.value.map((m) => m.id)))
const availablePersons = computed<SelectOption[]>(() =>
  (candidatesQuery.data.value?.content ?? [])
    .filter((p) => {
      if (memberIds.value.has(p.id)) return false
      if (p.role === 'CANDIDATE' || p.role === 'ADMIN') return false
      return !(team.value && p.company?.id !== team.value.company.id);
    })
    .map((p) => ({ value: p.id, label: `${p.name} (${roleDisplayLabel[p.role]})` })),
)

const roleOptions: SelectOption[] = [
  { value: 'DEVELOPER', label: roleDisplayLabel.DEVELOPER },
  { value: 'TEAM_LEAD', label: roleDisplayLabel.TEAM_LEAD },
  { value: 'HR', label: roleDisplayLabel.HR },
  { value: 'MANAGER', label: roleDisplayLabel.MANAGER },
]

async function addMember() {
  if (!selectedPersonId.value) return
  try {
    await addMutation.mutateAsync(selectedPersonId.value)
    selectedPersonId.value = ''
    show('success', 'Участник добавлен в команду')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось добавить участника')
  }
}

async function removeMember(personId: string) {
  try {
    await removeMutation.mutateAsync(personId)
    show('success', 'Участник исключён из команды')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось исключить участника')
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <RouterLink :to="{ name: 'teams' }">← Все команды</RouterLink>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <EmptyState v-if="errorMessage" tone="danger" title="Не удалось открыть команду" :description="errorMessage" />
    <EmptyState v-else-if="loading" title="Загрузка команды…" />

    <div v-else-if="team" class="stack">
      <BaseCard padding="lg">
        <h1>{{ team.name }}</h1>
        <p class="muted">Компания: <strong>{{ team.company.name }}</strong> · Тимлид: <strong>{{ team.teamlead.name }}</strong></p>
      </BaseCard>

      <BaseCard v-if="canViewMembers" padding="none" class="table-card">
        <div class="table-card__header">
          <h2>Состав команды ({{ members.length }})</h2>
          <BaseSelect
            v-model="roleFilter"
            class="role-filter"
            placeholder="Все роли"
            :options="roleOptions"
          />
        </div>

        <form v-if="canManageMembers" class="add-member-bar" @submit.prevent="addMember">
          <BaseSelect
            v-model="selectedPersonId"
            class="add-member-bar__select"
            placeholder="Добавить сотрудника в команду"
            :options="availablePersons"
          />
          <BaseButton size="sm" variant="primary" type="submit" :loading="adding" :disabled="!selectedPersonId">
            Добавить
          </BaseButton>
        </form>

        <div v-if="!members.length" class="table-card__empty muted">Участников в команде пока нет.</div>
        <table v-else>
          <thead>
            <tr>
              <th>Сотрудник</th>
              <th>Email</th>
              <th>Роль</th>
              <th>GitHub</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="member in members" :key="member.id">
              <td><strong>{{ member.name }}</strong></td>
              <td class="muted">{{ member.email }}</td>
              <td><StatusBadge tone="info" :label="roleDisplayLabel[member.role]" /></td>
              <td class="muted">{{ member.githubUsername || '—' }}</td>
              <td>
                <div class="row actions">
                  <BaseButton
                    v-if="canViewAnalytics && (member.role === 'DEVELOPER' || member.role === 'TEAM_LEAD')"
                    size="sm"
                    variant="secondary"
                    :to="{ name: 'person-analytics', params: { personId: member.id } }"
                  >
                    Аналитика
                  </BaseButton>
                  <BaseButton
                    v-if="canManageMembers && member.id !== team.teamlead.id"
                    size="sm"
                    variant="danger"
                    @click="removeMember(member.id)"
                  >
                    Исключить
                  </BaseButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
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

.role-filter {
  min-width: 180px;
}

.add-member-bar {
  display: flex;
  gap: var(--space-s);
  align-items: center;
  flex-wrap: wrap;
  padding: 0 var(--space-l) var(--space-m);
}

.add-member-bar__select {
  flex: 1;
  min-width: 240px;
}

.table-card__empty {
  padding: 0 var(--space-l) var(--space-l);
}

.actions {
  justify-content: flex-end;
}
</style>
