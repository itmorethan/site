<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { can } from '@/app/permissions'
import { useSession } from '@/features/auth/useSession'
import { useCompanies } from '@/features/catalogs/queries'
import ContestActivityPanel from '@/features/contests/components/ContestActivityPanel.vue'
import ContestTasksCard from '@/features/contests/components/ContestTasksCard.vue'
import { useContest, useContestTasks, useCreateContest, useUpdateContest } from '@/features/contests/queries'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BackLink, BaseButton, BaseCard, BaseInput, BaseSelect, EmptyState, type SelectOption } from '@/shared/ui'

const { contestId = undefined } = defineProps<{ contestId?: string }>()

const router = useRouter()
const { person } = useSession()
const { show, notifyError } = useNotifications()
const isEdit = computed(() => Boolean(contestId))
const isAdmin = computed(() => can.isAdmin(person.value))

const contestQuery = useContest(() => contestId ?? '')
const contestTasksQuery = useContestTasks(() => contestId ?? '')
const companiesQuery = useCompanies({ size: 100, sort: 'name', order: 'asc' })

const createMutation = useCreateContest()
const updateMutation = useUpdateContest(() => contestId ?? '')

function parseMinutes(iso: string): number {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso)
  if (!match) return 90
  return Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0) || 90
}

const name = ref('')
const durationMinutes = ref<number | string>(90)
const contestMaxAttempts = ref<number | string>(1)
const companyId = ref('')
const touched = ref(false)

const companyOptions = computed<SelectOption[]>(() =>
  (companiesQuery.data.value?.content ?? []).map((c) => ({ value: c.id, label: c.name })),
)

watch(
  () => contestId,
  () => {
    touched.value = false
    if (!contestId) {
      name.value = ''
      durationMinutes.value = 90
      contestMaxAttempts.value = 1
      companyId.value = ''
    }
  },
)

watch(
  () => contestQuery.data.value,
  (contest) => {
    if (!contest) return
    name.value = contest.name
    durationMinutes.value = parseMinutes(contest.duration)
    contestMaxAttempts.value = contest.maxAttempts
  },
  { immediate: true },
)

const contestTasks = computed(() => contestTasksQuery.data.value ?? [])
const loading = computed(() => isEdit.value && contestQuery.isPending.value)
const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)

const nameError = computed(() => (!name.value.trim() ? 'Введите название контеста' : null))
const durationError = computed(() => (Number(durationMinutes.value) > 0 ? null : 'Укажите длительность в минутах'))
const maxAttemptsError = computed(() =>
  Number(contestMaxAttempts.value) >= 1 ? null : 'Укажите минимум 1 попытку',
)
const companyError = computed(() =>
  isAdmin.value && !isEdit.value && !companyId.value ? 'Выберите компанию' : null,
)

async function saveContest() {
  touched.value = true
  if (nameError.value || durationError.value || maxAttemptsError.value || companyError.value) return

  const payload = {
    name: name.value.trim(),
    duration: `PT${Number(durationMinutes.value)}M`,
    maxAttempts: Math.max(1, Number(contestMaxAttempts.value) || 1),
    ...(isAdmin.value && !isEdit.value ? { companyId: companyId.value } : {}),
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
    notifyError(e, 'Не удалось сохранить контест')
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <BackLink :to="{ name: 'contests' }">Все контесты</BackLink>
    </div>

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

          <BaseSelect
            v-if="isAdmin && !isEdit"
            v-model="companyId"
            label="Компания"
            placeholder="Выберите компанию"
            :options="companyOptions"
            :error="touched ? companyError : null"
            required
          />

          <div class="form-grid">
            <BaseInput
              v-model="durationMinutes"
              label="Длительность попытки, мин"
              type="number"
              min="1"
              :error="touched ? durationError : null"
              required
            />
            <BaseInput
              v-model="contestMaxAttempts"
              label="Лимит попыток контеста"
              type="number"
              min="1"
              :error="touched ? maxAttemptsError : null"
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

      <ContestTasksCard v-if="isEdit && contestId" :contest-id="contestId" :contest-tasks="contestTasks" />

      <ContestActivityPanel
        v-if="isEdit && contestId"
        :contest-id="contestId"
        :contest-tasks="contestTasks"
        :is-admin="isAdmin"
      />
    </div>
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

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
