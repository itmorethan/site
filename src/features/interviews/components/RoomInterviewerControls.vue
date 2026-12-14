<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { roleLabel } from '@/features/interviews/livecoding/labels'
import {
  useExtendInterview,
  useInviteParticipant,
  useParticipants,
  useRemoveParticipant,
  useUpdateInterviewStatus,
} from '@/features/interviews/queries'
import type { LiveSession } from '@/features/interviews/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput } from '@/shared/ui'

const { interviewId, session, enabled } = defineProps<{
  interviewId: string
  session: LiveSession | null
  enabled: boolean
}>()

const { show, notifyError } = useNotifications()

const participantsQuery = useParticipants(
  () => interviewId,
  () => enabled,
)
const roster = computed(() => participantsQuery.data.value ?? [])

watch(participantsQuery.error, (err) => {
  if (err) notifyError(err, String(err))
})

const extendMutation = useExtendInterview(() => interviewId)
const updateStatusMutation = useUpdateInterviewStatus(() => interviewId)
const inviteMutation = useInviteParticipant(() => interviewId)
const removeMutation = useRemoveParticipant(() => interviewId)

const extendMinutes = ref<number | string>(10)
const inviteId = ref('')

const extending = computed(() => extendMutation.isPending.value)
const updatingStatus = computed(() => updateStatusMutation.isPending.value)
const inviting = computed(() => inviteMutation.isPending.value)

async function run(action: () => Promise<unknown>, success?: string) {
  try {
    await action()
    if (success) show('success', success)
  } catch (e) {
    notifyError(e, String(e))
  }
}

const extend = () => run(() => extendMutation.mutateAsync(Number(extendMinutes.value)))
const finish = (status: 'COMPLETED' | 'CANCELLED') => run(() => updateStatusMutation.mutateAsync(status))
const invite = () =>
  run(async () => {
    await inviteMutation.mutateAsync(inviteId.value.trim())
    inviteId.value = ''
  }, 'Участник приглашён')
const remove = (personId: string) => run(() => removeMutation.mutateAsync(personId))
</script>

<template>
  <BaseCard padding="sm" class="stack-sm">
    <h3>Управление</h3>
    <div class="row">
      <BaseInput v-model="extendMinutes" class="extend-input" type="number" min="1" />
      <span class="muted">мин.</span>
      <BaseButton
        size="sm"
        variant="secondary"
        :loading="extending"
        :disabled="!session?.extension?.remainingMinutes"
        @click="extend"
      >
        Продлить
      </BaseButton>
    </div>
    <p v-if="session?.extension" class="muted">
      Минимум {{ session.extension.minMinutes }} мин., осталось {{ session.extension.remainingMinutes }} мин.
    </p>
    <div class="row">
      <BaseButton size="sm" variant="primary" :loading="updatingStatus" @click="finish('COMPLETED')">
        Завершить
      </BaseButton>
      <BaseButton size="sm" variant="danger" :loading="updatingStatus" @click="finish('CANCELLED')">
        Отменить
      </BaseButton>
    </div>

    <h3 class="controls-subtitle">Приглашённые</h3>
    <ul class="participants">
      <li v-for="participant in roster" :key="participant.person.id" class="participant-row">
        <span>{{ participant.person.name }}</span>
        <span class="muted">{{ roleLabel[participant.role] }}</span>
        <span class="spacer" />
        <BaseButton
          v-if="participant.role === 'MEMBER'"
          size="sm"
          variant="danger"
          @click="remove(participant.person.id)"
        >
          Удалить
        </BaseButton>
      </li>
    </ul>
    <form class="row" @submit.prevent="inviteId.trim() && invite()">
      <BaseInput v-model="inviteId" class="invite-input" placeholder="ID сотрудника" mono />
      <BaseButton size="sm" variant="secondary" type="submit" :loading="inviting" :disabled="!inviteId.trim()">
        Пригласить
      </BaseButton>
    </form>
    <p class="muted">Демо: dev@demo.local — 00000000-0000-0000-0000-00000000a003</p>
  </BaseCard>
</template>

<style scoped>
.participants {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.participant-row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
}

.extend-input {
  width: 88px;
}

.invite-input {
  flex: 1;
  min-width: 160px;
}

.controls-subtitle {
  margin-top: var(--space-s);
}
</style>
