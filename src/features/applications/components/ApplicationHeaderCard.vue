<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useHireCandidate, useUpdateApplicationStatus } from '@/features/applications/queries'
import type { Application } from '@/features/applications/types'
import ScheduleInterviewModal from '@/features/interviews/components/ScheduleInterviewModal.vue'
import type { Vacancy } from '@/features/vacancies/types'
import type { ApplicationStatus } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseCheckbox, BaseSelect, ConfirmModal, StatusBadge, type SelectOption } from '@/shared/ui'
import { applicationStatusLabel, applicationStatusTone } from '@/shared/utils/format'

const { application, canChangeStatus, canScheduleInterview, canHire } = defineProps<{
  application: Application
  vacancy: Vacancy | null
  canChangeStatus: boolean
  canScheduleInterview: boolean
  canHire: boolean
}>()

const PIPELINE_STEPS: ApplicationStatus[] = ['NEW', 'REVIEW', 'CONTEST', 'INTERVIEW', 'OFFER']

const statusOptions: SelectOption[] = [
  { value: 'NEW', label: applicationStatusLabel.NEW },
  { value: 'REVIEW', label: applicationStatusLabel.REVIEW },
  { value: 'CONTEST', label: applicationStatusLabel.CONTEST },
  { value: 'INTERVIEW', label: applicationStatusLabel.INTERVIEW },
  { value: 'OFFER', label: applicationStatusLabel.OFFER },
  { value: 'REJECTED', label: applicationStatusLabel.REJECTED },
]

const { show, notifyError } = useNotifications()
const updateStatusMutation = useUpdateApplicationStatus(() => application.id)
const hireMutation = useHireCandidate(() => application.id)

const selectedStatus = ref<ApplicationStatus>(application.status)
const hireModalOpen = ref(false)
const closeVacancyOnHire = ref(false)
const scheduleModalOpen = ref(false)

watch(
  () => application.status,
  (status) => {
    selectedStatus.value = status
  },
)

const updatingStatus = computed(() => updateStatusMutation.isPending.value)
const hiring = computed(() => hireMutation.isPending.value)
const currentStepIndex = computed(() => PIPELINE_STEPS.indexOf(application.status))

async function applyStatus() {
  if (selectedStatus.value === application.status) return
  try {
    await updateStatusMutation.mutateAsync(selectedStatus.value)
    show('success', `Статус отклика изменён на «${applicationStatusLabel[selectedStatus.value]}»`)
  } catch (e) {
    notifyError(e, 'Не удалось изменить статус отклика')
  }
}

async function confirmHire() {
  try {
    const hired = await hireMutation.mutateAsync(closeVacancyOnHire.value)
    hireModalOpen.value = false
    show('success', `Кандидат ${hired.name} трудоустроен в команду (роль: ${hired.role})`)
  } catch (e) {
    notifyError(e, 'Не удалось трудоустроить кандидата')
  }
}
</script>

<template>
  <BaseCard title="Ход отбора">
    <template #actions>
      <StatusBadge :tone="applicationStatusTone[application.status]" :label="applicationStatusLabel[application.status]" />
    </template>

    <ol v-if="application.status !== 'REJECTED'" class="pipeline">
      <li
        v-for="(step, idx) in PIPELINE_STEPS"
        :key="step"
        class="pipeline__step"
        :class="{
          'pipeline__step--done': idx < currentStepIndex,
          'pipeline__step--current': idx === currentStepIndex,
        }"
      >
        <span class="pipeline__dot" />
        <span>{{ applicationStatusLabel[step] }}</span>
      </li>
    </ol>

    <div v-if="canChangeStatus" class="workflow-bar">
      <BaseSelect v-model="selectedStatus" class="workflow-bar__select" :options="statusOptions" />
      <BaseButton
        size="sm"
        variant="secondary"
        :loading="updatingStatus"
        :disabled="selectedStatus === application.status"
        @click="applyStatus"
      >
        Изменить статус
      </BaseButton>
      <span class="spacer" />
      <BaseButton
        v-if="canScheduleInterview"
        size="sm"
        variant="secondary"
        icon="calendar"
        @click="scheduleModalOpen = true"
      >
        Назначить интервью
      </BaseButton>
      <BaseButton
        v-if="canHire && application.status === 'OFFER'"
        size="sm"
        variant="primary"
        @click="hireModalOpen = true"
      >
        Трудоустроить кандидата
      </BaseButton>
    </div>

    <ConfirmModal
      v-model:open="hireModalOpen"
      title="Трудоустроить кандидата?"
      message="Кандидат будет добавлен в команду вакансии и получит роль разработчика."
      confirm-label="Трудоустроить"
      :loading="hiring"
      @confirm="confirmHire"
    >
      <BaseCheckbox v-model="closeVacancyOnHire" label="Также закрыть вакансию после найма" />
    </ConfirmModal>

    <ScheduleInterviewModal
      v-model:open="scheduleModalOpen"
      :application-id="application.id"
      @scheduled="show('success', 'Интервью назначено кандидату')"
    />
  </BaseCard>
</template>

<style scoped>
.pipeline {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  gap: var(--space-s);
  flex-wrap: wrap;
}

.pipeline__step {
  display: inline-flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
  color: var(--color-text-muted);
}

.pipeline__step:not(:last-child)::after {
  content: '';
  width: 24px;
  height: 2px;
  border-radius: var(--radius-pill);
  background: var(--color-border);
}

.pipeline__dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid var(--color-border-strong);
  background: var(--color-surface);
}

.pipeline__step--done {
  color: var(--color-text);
}

.pipeline__step--done .pipeline__dot {
  border-color: var(--color-success-strong);
  background: var(--color-success-strong);
}

.pipeline__step--current {
  color: var(--color-text);
  font-weight: var(--font-weight-semibold);
}

.pipeline__step--current .pipeline__dot {
  border-color: var(--color-process-strong);
  background: var(--color-process-strong);
  box-shadow: inset 0 0 0 2px var(--color-surface);
}

.workflow-bar {
  display: flex;
  align-items: flex-end;
  gap: var(--space-s);
  flex-wrap: wrap;
  margin-top: var(--space-m);
  padding-top: var(--space-m);
  border-top: 1px solid var(--color-border);
}

.workflow-bar__select {
  min-width: 200px;
}
</style>
