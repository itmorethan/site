<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { Interview } from '@/features/interviews/types'
import { BaseButton, BaseDateInput, BaseInput, BaseModal } from '@/shared/ui'
import { useScheduleInterview } from '@/features/interviews/queries'

const open = defineModel<boolean>('open', { default: false })

const { applicationId = undefined } = defineProps<{
  applicationId?: string
}>()

const emit = defineEmits<{
  scheduled: [interview: Interview]
}>()

function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const appIdInput = ref('')
const startLocal = ref('')
const endLocal = ref('')
const error = ref<string | null>(null)

const scheduleMutation = useScheduleInterview()
const saving = computed(() => scheduleMutation.isPending.value)

watch(open, (isOpen) => {
  if (!isOpen) return
  error.value = null
  appIdInput.value = applicationId ?? ''
  const start = new Date(Date.now() + 3600_000)
  const end = new Date(start.getTime() + 3600_000)
  startLocal.value = toLocalInput(start)
  endLocal.value = toLocalInput(end)
})

async function submit() {
  error.value = null
  const targetAppId = (applicationId ?? appIdInput.value).trim()
  if (!targetAppId) {
    error.value = 'Укажите ID отклика кандидата'
    return
  }
  const startDate = new Date(startLocal.value)
  const endDate = new Date(endLocal.value)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    error.value = 'Время окончания должно быть позже времени начала'
    return
  }

  try {
    const created = await scheduleMutation.mutateAsync({
      applicationId: targetAppId,
      scheduledStart: startDate.toISOString(),
      scheduledEnd: endDate.toISOString(),
    })
    open.value = false
    emit('scheduled', created)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Не удалось назначить интервью'
  }
}
</script>

<template>
  <BaseModal v-model:open="open" title="Назначить интервью" size="sm">
    <form id="schedule-interview-form" class="stack" @submit.prevent="submit">
      <BaseInput
        v-if="!applicationId"
        v-model="appIdInput"
        label="ID отклика (applicationId)"
        placeholder="00000000-0000-0000-0000-000000000000"
        mono
        required
      />

      <BaseDateInput v-model="startLocal" label="Начало интервью" mode="datetime" required />
      <BaseDateInput v-model="endLocal" label="Окончание интервью" mode="datetime" required />

      <p v-if="error" class="field-error">{{ error }}</p>
    </form>

    <template #footer>
      <BaseButton variant="secondary" :disabled="saving" @click="open = false">Отмена</BaseButton>
      <BaseButton variant="primary" type="submit" form="schedule-interview-form" :loading="saving">
        Назначить
      </BaseButton>
    </template>
  </BaseModal>
</template>
