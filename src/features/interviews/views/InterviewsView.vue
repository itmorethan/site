<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/shared/api/http'
import { recordingUrl } from '@/features/interviews/api'
import type { Interview } from '@/features/interviews/types'
import type { InterviewStatus } from '@/shared/api/types'
import InterviewFeedbackModal from '@/features/interviews/components/InterviewFeedbackModal.vue'
import ScheduleInterviewModal from '@/features/interviews/components/ScheduleInterviewModal.vue'
import { BaseButton, BaseCard, BaseInput, BaseModal, EmptyState, SkillTag, StatusBadge } from '@/shared/ui'
import { useInterviewCode, useInterviews } from '@/features/interviews/queries'
import { useNotifications } from '@/shared/composables/useNotifications'
import { useSession } from '@/features/auth/useSession'
import { recordingLabel, recordingTone, statusLabel, statusTone } from '@/features/interviews/livecoding/labels'
import { can } from '@/app/permissions'
import { getErrorMessage } from '@/shared/utils/errors'
import { formatDateTime, interviewDecisionLabel, interviewDecisionTone } from '@/shared/utils/format'

const { person } = useSession()
const router = useRouter()
const { show } = useNotifications()

const interviewsQuery = useInterviews()
const manualId = ref('')
const statusFilter = ref<InterviewStatus | ''>('')
const selectedCodeId = ref<string | null>(null)
const selectedFeedbackId = ref<string | null>(null)
const scheduleModalOpen = ref(false)
const codeQuery = useInterviewCode(selectedCodeId)

const allInterviews = computed(() => interviewsQuery.data.value ?? [])
const interviews = computed(() =>
  statusFilter.value ? allInterviews.value.filter((item) => item.status === statusFilter.value) : allInterviews.value,
)
const loading = computed(() => interviewsQuery.isPending.value)
const code = computed(() => (selectedCodeId.value ? (codeQuery.data.value ?? null) : null))
const codeLoading = computed(() => codeQuery.isPending.value)

const codeModalOpen = computed({
  get: () => selectedCodeId.value !== null,
  set: (value: boolean) => {
    if (!value) selectedCodeId.value = null
  },
})

const feedbackModalOpen = computed({
  get: () => selectedFeedbackId.value !== null,
  set: (value: boolean) => {
    if (!value) selectedFeedbackId.value = null
  },
})

const listError = computed(() => {
  const err = interviewsQuery.error.value
  if (!err) return null
  return err instanceof ApiError && err.status === 403
    ? 'Список интервью недоступен для вашей роли'
    : 'Не удалось загрузить интервью'
})

const codeError = computed(() => {
  const err = selectedCodeId.value ? codeQuery.error.value : null
  return err ? getErrorMessage(err, 'Не удалось загрузить код') : null
})

const canJoinRoom = computed(() => can.joinInterviewRoom(person.value))
const canSchedule = computed(() => can.scheduleInterview(person.value))
const canViewFeedback = computed(() => can.viewInterviewFeedback(person.value))
const canEditFeedback = computed(() => can.editInterviewFeedback(person.value))
const canViewResults = computed(() => can.viewInterviewResults(person.value))

const statusTabs: { value: InterviewStatus | ''; label: string }[] = [
  { value: '', label: 'Все' },
  { value: 'SCHEDULED', label: 'Запланировано' },
  { value: 'COMPLETED', label: 'Завершено' },
  { value: 'CANCELLED', label: 'Отменено' },
]

function isOpen(interview: Interview): boolean {
  return interview.status === 'SCHEDULED' && interview.endedAt === null
}

function canShowFeedback(interview: Interview): boolean {
  if (!canViewFeedback.value) return false
  if (can.isCandidate(person.value)) return interview.status === 'COMPLETED'
  return interview.status !== 'SCHEDULED' || interview.endedAt !== null || Boolean(interview.feedback)
}

function openRoom(interviewId: string) {
  void router.push({ name: 'room', params: { interviewId } })
}

function showCode(interviewId: string) {
  if (selectedCodeId.value === interviewId && codeQuery.isError.value) {
    void codeQuery.refetch()
    return
  }
  selectedCodeId.value = interviewId
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Интервью</h1>
      <BaseButton v-if="canSchedule" variant="primary" @click="scheduleModalOpen = true">Назначить интервью</BaseButton>
    </div>

    <div class="status-tabs">
      <SkillTag
        v-for="tab in statusTabs"
        :key="tab.value || 'ALL'"
        :label="tab.label"
        :active="statusFilter === tab.value"
        clickable
        @click="statusFilter = tab.value"
      />
    </div>

    <BaseCard v-if="canJoinRoom" class="manual-card" padding="sm">
      <form class="manual-form" @submit.prevent="manualId.trim() && openRoom(manualId.trim())">
        <BaseInput
          v-model="manualId"
          class="manual-form__input"
          placeholder="Открыть комнату по ID (00000000-0000-0000-0000-000000000000)"
          mono
        />
        <BaseButton variant="secondary" type="submit" :disabled="!manualId.trim()">Открыть комнату</BaseButton>
      </form>
    </BaseCard>

    <EmptyState v-if="listError" tone="danger" title="Не удалось загрузить список" :description="listError" />
    <EmptyState v-else-if="loading" title="Загрузка интервью…" />
    <EmptyState v-else-if="!interviews.length" title="Интервью пока нет" description="Запланированные собеседования появятся здесь." />

    <BaseCard v-else padding="none" class="table-card">
      <table>
        <thead>
          <tr>
            <th>Вакансия</th>
            <th>Кандидат</th>
            <th>Время</th>
            <th>Статус</th>
            <th>Запись</th>
            <th>Решение</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="interview in interviews" :key="interview.id">
            <td><strong>{{ interview.vacancy.title }}</strong></td>
            <td>{{ interview.candidate.name }}</td>
            <td>
              <div>{{ formatDateTime(interview.scheduledStart) }} — {{ formatDateTime(interview.scheduledEnd) }}</div>
              <div v-if="interview.extendedMinutes" class="muted">продлено на {{ interview.extendedMinutes }} мин.</div>
            </td>
            <td>
              <StatusBadge :tone="statusTone(interview)" :label="statusLabel(interview)" />
            </td>
            <td>
              <StatusBadge
                v-if="interview.recordingStatus"
                :tone="recordingTone[interview.recordingStatus]"
                :label="recordingLabel[interview.recordingStatus]"
              />
              <span v-else class="muted">{{ interview.hasRecording ? 'доступна' : '—' }}</span>
            </td>
            <td>
              <StatusBadge
                v-if="interview.feedback"
                :tone="interviewDecisionTone[interview.feedback.decision]"
                :label="`${interviewDecisionLabel[interview.feedback.decision]} (${interview.feedback.score}/10)`"
              />
              <span v-else class="muted">—</span>
            </td>
            <td>
              <div class="row actions">
                <BaseButton v-if="canJoinRoom && isOpen(interview)" size="sm" variant="primary" @click="openRoom(interview.id)">
                  В комнату
                </BaseButton>
                <BaseButton
                  v-if="canShowFeedback(interview)"
                  size="sm"
                  variant="secondary"
                  @click="selectedFeedbackId = interview.id"
                >
                  Фидбек
                </BaseButton>
                <template v-if="canViewResults && (interview.endedAt || interview.status === 'COMPLETED')">
                  <BaseButton size="sm" variant="secondary" @click="showCode(interview.id)">Код</BaseButton>
                  <BaseButton
                    v-if="interview.recordingStatus === 'AVAILABLE' || interview.hasRecording"
                    size="sm"
                    variant="secondary"
                    :href="recordingUrl(interview.id)"
                    target="_blank"
                    rel="noopener"
                  >
                    Запись
                  </BaseButton>
                </template>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </BaseCard>

    <BaseModal v-model:open="codeModalOpen" title="Код интервью" size="lg">
      <p v-if="codeLoading" class="muted">Загрузка…</p>
      <p v-else-if="codeError" class="field-error">{{ codeError }}</p>
      <pre v-else class="code-preview mono">{{ code?.code || '(пусто)' }}</pre>
      <template #footer>
        <BaseButton variant="secondary" @click="codeModalOpen = false">Закрыть</BaseButton>
      </template>
    </BaseModal>

    <ScheduleInterviewModal
      v-model:open="scheduleModalOpen"
      @scheduled="show('success', 'Интервью успешно назначено')"
    />

    <InterviewFeedbackModal
      v-model:open="feedbackModalOpen"
      :interview-id="selectedFeedbackId"
      :can-edit="canEditFeedback"
      @saved="show('success', 'Фидбек по интервью сохранён')"
    />
  </div>
</template>

<style scoped>
.status-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-s);
  margin-bottom: var(--space-m);
}

.manual-card {
  margin-bottom: var(--space-l);
}

.manual-form {
  display: flex;
  gap: var(--space-s);
  align-items: center;
  flex-wrap: wrap;
}

.manual-form__input {
  flex: 1;
  min-width: 260px;
}

.table-card {
  overflow-x: auto;
}

.actions {
  justify-content: flex-end;
}

.code-preview {
  white-space: pre-wrap;
  margin: 0;
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-s);
  overflow-x: auto;
}
</style>
