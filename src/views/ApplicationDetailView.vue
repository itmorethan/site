<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/api/http'
import { downloadResume } from '@/api/resumes'
import type { ApplicationStatus, WorkFormat } from '@/api/types'
import ApplicationScoringCard from '@/components/ApplicationScoringCard.vue'
import BannerList from '@/components/BannerList.vue'
import ScheduleInterviewModal from '@/components/ScheduleInterviewModal.vue'
import {
  BaseButton,
  BaseCard,
  BaseInput,
  BaseSelect,
  BaseTextarea,
  ConfirmModal,
  EmptyState,
  SkillTag,
  StatusBadge,
  type SelectOption,
} from '@/components/ui'
import {
  useApplication,
  useHireCandidate,
  useUpdateApplicationStatus,
  useUpdateForm,
  useUpdateResume,
} from '@/composables/useApplications'
import { useBanners } from '@/composables/useBanners'
import { useSkills } from '@/composables/useCatalogs'
import { useSession } from '@/composables/useSession'
import { useVacancy } from '@/composables/useVacancies'
import { applicationStatusLabel, applicationStatusTone, formatSalary, workFormatLabel } from '@/utils/format'

const MAX_RESUME_BYTES = 5 * 1024 * 1024
const ALLOWED_EXTENSIONS = /\.(pdf|png|jpe?g|docx)$/i
const PIPELINE_STEPS: ApplicationStatus[] = ['NEW', 'REVIEW', 'CONTEST', 'INTERVIEW', 'OFFER']

const { applicationId } = defineProps<{ applicationId: string }>()

const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const applicationQuery = useApplication(() => applicationId)
const application = computed(() => applicationQuery.data.value ?? null)
const loading = computed(() => applicationQuery.isPending.value)
const errorMessage = computed(() => {
  const err = applicationQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить отклик'
})

const vacancyQuery = useVacancy(() => application.value?.vacancyId ?? '')
const vacancy = computed(() => vacancyQuery.data.value ?? null)

const skillsQuery = useSkills()
const allSkills = computed(() => skillsQuery.data.value ?? [])
const skillMap = computed(() => new Map(allSkills.value.map((skill) => [skill.id, skill.name])))

const updateResumeMutation = useUpdateResume(() => applicationId)
const updateFormMutation = useUpdateForm(() => applicationId)
const updateStatusMutation = useUpdateApplicationStatus(() => applicationId)
const hireMutation = useHireCandidate(() => applicationId)

const isFinalStatus = computed(() => application.value?.status === 'OFFER' || application.value?.status === 'REJECTED')
const canDownloadResume = computed(() =>
  ['CANDIDATE', 'HR', 'TEAM_LEAD', 'MANAGER', 'ADMIN'].includes(person.value?.role ?? ''),
)
const canEditResumeAndForm = computed(
  () =>
    person.value?.role === 'ADMIN' ||
    (person.value?.role === 'CANDIDATE' && !isFinalStatus.value),
)
const canViewScoring = computed(() => ['HR', 'TEAM_LEAD', 'ADMIN'].includes(person.value?.role ?? ''))
const canChangeStatus = computed(() => ['HR', 'TEAM_LEAD', 'ADMIN'].includes(person.value?.role ?? ''))
const canHire = computed(() => ['HR', 'ADMIN'].includes(person.value?.role ?? ''))
const canScheduleInterview = computed(
  () => ['TEAM_LEAD', 'ADMIN'].includes(person.value?.role ?? '') && !isFinalStatus.value,
)

const updatingResume = computed(() => updateResumeMutation.isPending.value)
const updatingForm = computed(() => updateFormMutation.isPending.value)
const updatingStatus = computed(() => updateStatusMutation.isPending.value)
const hiring = computed(() => hireMutation.isPending.value)
const downloading = ref(false)

const selectedStatus = ref<ApplicationStatus>('NEW')
const hireModalOpen = ref(false)
const closeVacancyOnHire = ref(false)
const scheduleModalOpen = ref(false)

watch(
  application,
  (val) => {
    if (val) selectedStatus.value = val.status
  },
  { immediate: true },
)

const statusOptions: SelectOption[] = [
  { value: 'NEW', label: applicationStatusLabel.NEW },
  { value: 'REVIEW', label: applicationStatusLabel.REVIEW },
  { value: 'CONTEST', label: applicationStatusLabel.CONTEST },
  { value: 'INTERVIEW', label: applicationStatusLabel.INTERVIEW },
  { value: 'OFFER', label: applicationStatusLabel.OFFER },
  { value: 'REJECTED', label: applicationStatusLabel.REJECTED },
]

const editingForm = ref(false)
const university = ref('')
const workFormat = ref<WorkFormat | ''>('')
const motivation = ref('')
const jobExp = ref('')
const petProjects = ref('')
const selectedSkillIds = ref<string[]>([])

const workFormatOptions: SelectOption[] = [
  { value: 'OFFICE', label: workFormatLabel.OFFICE },
  { value: 'DISTANT', label: workFormatLabel.DISTANT },
  { value: 'HYBRID', label: workFormatLabel.HYBRID },
]

const currentStepIndex = computed(() => {
  if (!application.value) return -1
  return PIPELINE_STEPS.indexOf(application.value.status)
})

function startEditForm() {
  if (!application.value) return
  const form = application.value.form
  university.value = form.university ?? ''
  workFormat.value = form.workFormat ?? ''
  motivation.value = form.motivation ?? ''
  jobExp.value = form.jobExp ?? ''
  petProjects.value = form.petProjects ?? ''
  selectedSkillIds.value = [...form.skillIds]
  editingForm.value = true
}

function toggleSkill(skillId: string) {
  if (selectedSkillIds.value.includes(skillId)) {
    selectedSkillIds.value = selectedSkillIds.value.filter((id) => id !== skillId)
  } else {
    selectedSkillIds.value = [...selectedSkillIds.value, skillId]
  }
}

async function saveForm() {
  if (!application.value) return
  try {
    await updateFormMutation.mutateAsync({
      formId: application.value.form.id,
      body: {
        university: university.value.trim() || null,
        workFormat: workFormat.value || null,
        motivation: motivation.value.trim() || null,
        jobExp: jobExp.value.trim() || null,
        petProjects: petProjects.value.trim() || null,
        skillIds: selectedSkillIds.value,
      },
    })
    editingForm.value = false
    show('success', 'Анкета обновлена')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось обновить анкету')
  }
}

async function onReplaceResume(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !application.value) return

  if (file.size > MAX_RESUME_BYTES) {
    show('danger', 'Размер файла не должен превышать 5 МБ')
    return
  }
  if (!ALLOWED_EXTENSIONS.test(file.name)) {
    show('danger', 'Поддерживаются форматы PDF, PNG, JPG, DOCX')
    return
  }

  try {
    await updateResumeMutation.mutateAsync({ resumeId: application.value.resume.id, file })
    show('success', 'Файл резюме обновлён')
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось обновить резюме')
  }
}

async function onDownloadResume() {
  if (!application.value) return
  downloading.value = true
  try {
    const blob = await downloadResume(application.value.resume.id)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = application.value.resume.filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось скачать резюме')
  } finally {
    downloading.value = false
  }
}

async function applyStatus() {
  if (!application.value || selectedStatus.value === application.value.status) return
  try {
    await updateStatusMutation.mutateAsync(selectedStatus.value)
    show('success', `Статус отклика изменён на «${applicationStatusLabel[selectedStatus.value]}»`)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось изменить статус отклика')
  }
}

async function confirmHire() {
  try {
    const hired = await hireMutation.mutateAsync(closeVacancyOnHire.value)
    hireModalOpen.value = false
    show('success', `Кандидат ${hired.name} трудоустроен в команду (роль: ${hired.role})`)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось трудоустроить кандидата')
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <RouterLink :to="{ name: 'applications' }">← К списку откликов</RouterLink>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <EmptyState v-if="errorMessage" tone="danger" title="Не удалось открыть отклик" :description="errorMessage">
      <template #actions>
        <BaseButton variant="secondary" :to="{ name: 'applications' }">К откликам</BaseButton>
      </template>
    </EmptyState>
    <EmptyState v-else-if="loading" title="Загрузка отклика…" />

    <div v-else-if="application" class="stack">
      <BaseCard padding="lg">
        <div class="header-row">
          <div>
            <h1>{{ vacancy?.title ?? `Отклик #${application.id.slice(0, 8)}` }}</h1>
            <div v-if="vacancy" class="muted">
              {{ vacancy.company.name }} · {{ formatSalary(vacancy.salary) }}
              <template v-if="vacancy.city"> · {{ vacancy.city }}</template>
            </div>
          </div>
          <div class="row">
            <StatusBadge
              :tone="applicationStatusTone[application.status]"
              :label="applicationStatusLabel[application.status]"
            />
            <BaseButton
              size="sm"
              variant="secondary"
              :to="{ name: 'vacancy-detail', params: { vacancyId: application.vacancyId } }"
            >
              Открыть вакансию
            </BaseButton>
          </div>
        </div>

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
      </BaseCard>

      <BaseCard>
        <div class="section-header">
          <h2>Резюме</h2>
          <div v-if="canDownloadResume || canEditResumeAndForm" class="row">
            <BaseButton v-if="canDownloadResume" size="sm" variant="secondary" :loading="downloading" @click="onDownloadResume">
              Скачать
            </BaseButton>
            <label v-if="canEditResumeAndForm" class="replace-btn">
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.docx" hidden @change="onReplaceResume" />
              <span class="btn-like">{{ updatingResume ? 'Загрузка…' : 'Заменить файл' }}</span>
            </label>
          </div>
        </div>
        <p class="secondary">{{ application.resume.filename }}</p>
      </BaseCard>

      <BaseCard>
        <div class="section-header">
          <h2>Анкета кандидата</h2>
          <BaseButton v-if="canEditResumeAndForm && !editingForm" size="sm" variant="secondary" @click="startEditForm">
            Редактировать
          </BaseButton>
        </div>

        <form v-if="editingForm" class="stack" @submit.prevent="saveForm">
          <div class="form-grid">
            <BaseInput v-model="university" label="Учебное заведение" />
            <BaseSelect
              v-model="workFormat"
              label="Формат работы"
              placeholder="Не указан"
              :options="workFormatOptions"
            />
          </div>
          <BaseTextarea v-model="motivation" label="Мотивация" :rows="3" />
          <BaseTextarea v-model="jobExp" label="Опыт работы" :rows="3" />
          <BaseTextarea v-model="petProjects" label="Pet-проекты" :rows="3" />
          <div v-if="allSkills.length" class="stack-sm">
            <span class="field-label">Навыки</span>
            <div class="skills-wrap">
              <SkillTag
                v-for="skill in allSkills"
                :key="skill.id"
                :label="skill.name"
                :active="selectedSkillIds.includes(skill.id)"
                clickable
                @click="toggleSkill(skill.id)"
              />
            </div>
          </div>
          <div class="row">
            <BaseButton variant="primary" type="submit" :loading="updatingForm">Сохранить</BaseButton>
            <BaseButton variant="secondary" :disabled="updatingForm" @click="editingForm = false">Отмена</BaseButton>
          </div>
        </form>

        <dl v-else class="form-details">
          <div>
            <dt>Учебное заведение</dt>
            <dd>{{ application.form.university || 'Не указано' }}</dd>
          </div>
          <div>
            <dt>Формат работы</dt>
            <dd>{{ application.form.workFormat ? workFormatLabel[application.form.workFormat] : 'Не указан' }}</dd>
          </div>
          <div>
            <dt>Мотивация</dt>
            <dd class="pre-line">{{ application.form.motivation || 'Не указана' }}</dd>
          </div>
          <div>
            <dt>Опыт работы</dt>
            <dd class="pre-line">{{ application.form.jobExp || 'Не указан' }}</dd>
          </div>
          <div>
            <dt>Pet-проекты</dt>
            <dd class="pre-line">{{ application.form.petProjects || 'Не указаны' }}</dd>
          </div>
          <div v-if="application.form.skillIds.length">
            <dt>Навыки</dt>
            <dd class="skills-wrap">
              <SkillTag
                v-for="skillId in application.form.skillIds"
                :key="skillId"
                :label="skillMap.get(skillId) ?? skillId"
              />
            </dd>
          </div>
        </dl>
      </BaseCard>

      <ApplicationScoringCard
        v-if="canViewScoring"
        :application-id="application.id"
        @notify="(kind, msg) => show(kind, msg)"
      />

      <BaseCard v-if="application.contestResults.length" padding="none" class="table-card">
        <div class="table-card__header">
          <h2>Результаты контестов</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>Контест</th>
              <th>Решено задач</th>
              <th>Посылки</th>
              <th>Средняя AI-оценка</th>
              <th>Итоговый балл</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="result in application.contestResults" :key="result.contestId">
              <td>
                <RouterLink :to="{ name: 'contest-solve', params: { contestId: result.contestId } }">
                  <strong>{{ result.contestName }}</strong>
                </RouterLink>
              </td>
              <td>{{ result.tasksSolved }} / {{ result.totalTasks }}</td>
              <td>{{ result.submissionsCount }}</td>
              <td>{{ result.aiScoreAverage !== null ? result.aiScoreAverage.toFixed(1) : '—' }}</td>
              <td><strong>{{ result.score.toFixed(1) }}</strong></td>
            </tr>
          </tbody>
        </table>
      </BaseCard>
    </div>

    <ConfirmModal
      v-model:open="hireModalOpen"
      title="Трудоустроить кандидата?"
      message="Кандидат будет добавлен в команду вакансии и получит роль разработчика."
      confirm-label="Трудоустроить"
      :loading="hiring"
      @confirm="confirmHire"
    >
      <label class="checkbox-row">
        <input v-model="closeVacancyOnHire" type="checkbox" />
        <span>Также закрыть вакансию после найма</span>
      </label>
    </ConfirmModal>

    <ScheduleInterviewModal
      v-model:open="scheduleModalOpen"
      :application-id="application?.id"
      @scheduled="show('success', 'Интервью назначено кандидату')"
    />
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.header-row h1 {
  margin: 0 0 var(--space-xs);
}

.pipeline {
  list-style: none;
  padding: 0;
  margin: var(--space-l) 0 0;
  display: flex;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.pipeline__step {
  display: inline-flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
  color: var(--color-text-muted);
}

.pipeline__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--color-border-strong);
}

.pipeline__step--done {
  color: var(--color-success);
}

.pipeline__step--done .pipeline__dot {
  background: var(--color-success);
}

.pipeline__step--current {
  color: var(--color-primary);
  font-weight: 600;
}

.pipeline__step--current .pipeline__dot {
  background: var(--color-primary);
  box-shadow: 0 0 0 4px var(--color-primary-soft);
}

.workflow-bar {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  flex-wrap: wrap;
  margin-top: var(--space-m);
  padding-top: var(--space-m);
  border-top: 1px solid var(--color-border);
}

.workflow-bar__select {
  min-width: 190px;
}

.checkbox-row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
  cursor: pointer;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  margin-bottom: var(--space-m);
}

.section-header h2 {
  margin: 0;
}

.replace-btn {
  cursor: pointer;
}

.btn-like {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 12px;
  font-size: var(--font-size-s);
  font-weight: 500;
  border-radius: var(--radius-s);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
}

.btn-like:hover {
  background: var(--color-surface-subtle);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.field-label {
  font-size: var(--font-size-s);
  font-weight: 500;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.form-details {
  display: grid;
  gap: var(--space-m);
  margin: 0;
}

.form-details dt {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--color-text-muted);
  margin-bottom: var(--space-xs);
}

.form-details dd {
  margin: 0;
  color: var(--color-text);
}

.pre-line {
  white-space: pre-line;
}

.table-card {
  overflow-x: auto;
}

.table-card__header {
  padding: var(--space-l) var(--space-l) var(--space-s);
}

.table-card__header h2 {
  margin: 0;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
