<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/shared/api/http'
import { downloadResume } from '@/features/applications/api/resumes'
import type { LeaderboardEntry } from '@/features/vacancies/types'
import type { Skill } from '@/shared/api/types'
import { BaseButton, BaseModal, EmptyState, SkillTag, StatusBadge } from '@/shared/ui'
import { useApplication } from '@/features/applications/queries'
import { useContestTasks } from '@/features/contests/queries'
import { useSubmissions, useSubmissionSource } from '@/features/contests/submissionsQueries'
import {
  applicationStatusLabel,
  applicationStatusTone,
  formatDateTime,
  submissionStatusLabel,
  submissionStatusTone,
  submissionVerdictLabel,
  submissionVerdictTone,
  workFormatLabel,
} from '@/shared/utils/format'

type ModalTab = 'profile' | 'contests'

const open = defineModel<boolean>('open', { default: false })

const {
  entry = null,
  skills = [],
  canSchedule = false,
} = defineProps<{
  entry?: LeaderboardEntry | null
  skills?: Skill[]
  canSchedule?: boolean
}>()

const emit = defineEmits<{
  schedule: [applicationId: string]
}>()

const activeTab = ref<ModalTab>('profile')
const selectedContestId = ref('')
const viewedSubmissionId = ref<string | null>(null)
const downloading = ref(false)
const downloadError = ref<string | null>(null)

const applicationId = computed(() => (open.value && entry ? entry.applicationId : ''))
const applicationQuery = useApplication(applicationId)
const application = computed(() => applicationQuery.data.value ?? null)
const loadingApp = computed(() => applicationQuery.isPending.value)
const appError = computed(() => {
  const err = applicationQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить данные отклика'
})

const skillMap = computed(() => new Map(skills.map((s) => [s.id, s.name])))
const contestResults = computed(() => application.value?.contestResults ?? [])

watch(
  [open, () => entry?.applicationId],
  ([isOpen]) => {
    if (!isOpen) return
    activeTab.value = 'profile'
    selectedContestId.value = ''
    viewedSubmissionId.value = null
    downloadError.value = null
  },
)

watch(
  contestResults,
  (results) => {
    if (!results.length) {
      selectedContestId.value = ''
    } else if (!results.some((r) => r.contestId === selectedContestId.value)) {
      selectedContestId.value = results[0].contestId
    }
  },
  { immediate: true },
)

watch(selectedContestId, () => {
  viewedSubmissionId.value = null
})

const contestTasksQuery = useContestTasks(
  selectedContestId,
  () => open.value && activeTab.value === 'contests' && Boolean(selectedContestId.value),
)
const taskNameById = computed(() => new Map((contestTasksQuery.data.value ?? []).map((t) => [t.id, t.name])))

const submissionsFilter = computed(() => ({
  contestId: selectedContestId.value || undefined,
  senderId: entry?.candidate.id || undefined,
  size: 30,
}))
const submissionsQuery = useSubmissions(
  submissionsFilter,
  () => open.value && activeTab.value === 'contests' && Boolean(selectedContestId.value) && Boolean(entry?.candidate.id),
)
const submissions = computed(() => submissionsQuery.data.value?.content ?? [])
const loadingSubmissions = computed(() => submissionsQuery.isPending.value)

const sourceQuery = useSubmissionSource(viewedSubmissionId)
const sourceLoading = computed(() => sourceQuery.isPending.value)
const viewedSource = computed(() => sourceQuery.data.value ?? '')

const selectedContestName = computed(
  () => contestResults.value.find((r) => r.contestId === selectedContestId.value)?.contestName ?? '',
)

async function onDownloadResume() {
  if (!application.value) return
  downloading.value = true
  downloadError.value = null
  try {
    const blob = await downloadResume(application.value.resume.id)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = application.value.resume.filename
    link.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    downloadError.value = e instanceof ApiError ? e.message : 'Не удалось скачать резюме'
  } finally {
    downloading.value = false
  }
}

function toggleCode(submissionId: string) {
  viewedSubmissionId.value = viewedSubmissionId.value === submissionId ? null : submissionId
}
</script>

<template>
  <BaseModal v-model:open="open" :title="entry ? entry.candidate.name : 'Кандидат'" size="lg">
    <div v-if="entry" class="stack">
      <div class="summary-bar">
        <StatusBadge :tone="applicationStatusTone[entry.status]" :label="applicationStatusLabel[entry.status]" />
        <StatusBadge tone="info" :label="`Итоговый балл: ${entry.score.toFixed(2)}`" />
      </div>

      <div class="modal-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          class="modal-tab"
          :data-active="activeTab === 'profile'"
          :aria-selected="activeTab === 'profile'"
          @click="activeTab = 'profile'"
        >
          Анкета и резюме
        </button>
        <button
          type="button"
          role="tab"
          class="modal-tab"
          :data-active="activeTab === 'contests'"
          :aria-selected="activeTab === 'contests'"
          @click="activeTab = 'contests'"
        >
          Контесты и решения
          <span v-if="contestResults.length" class="modal-tab__count">{{ contestResults.length }}</span>
        </button>
      </div>

      <EmptyState v-if="appError" tone="danger" title="Ошибка загрузки" :description="appError" />
      <EmptyState v-else-if="loadingApp" title="Загрузка данных кандидата…" />

      <template v-else-if="application">
        <div v-if="activeTab === 'profile'" class="stack">
          <section class="panel">
            <h3>HR-метрики</h3>
            <div v-if="entry.scoreMetrics" class="metrics-grid">
              <div class="metric-box">
                <span class="metric-box__label">Мотивация</span>
                <strong>{{ entry.scoreMetrics.motivation }}</strong>
              </div>
              <div class="metric-box">
                <span class="metric-box__label">Soft skills</span>
                <strong>{{ entry.scoreMetrics.softSkills }}</strong>
              </div>
              <div class="metric-box">
                <span class="metric-box__label">Pet-проекты</span>
                <strong>{{ entry.scoreMetrics.petProjects }}</strong>
              </div>
              <div class="metric-box">
                <span class="metric-box__label">Опыт работы</span>
                <strong>{{ entry.scoreMetrics.jobExp }}</strong>
              </div>
              <div class="metric-box">
                <span class="metric-box__label">Hard skills</span>
                <strong>{{ entry.scoreMetrics.hardSkills }}</strong>
              </div>
              <div class="metric-box">
                <span class="metric-box__label">Формат работы</span>
                <strong>{{ entry.scoreMetrics.workFormat }}</strong>
              </div>
            </div>
            <p v-else class="muted panel__value">HR-оценок пока нет.</p>
          </section>

          <section class="panel">
            <div class="panel__header">
              <h3>Резюме</h3>
              <BaseButton
                size="sm"
                variant="secondary"
                :loading="downloading"
                @click="onDownloadResume"
              >
                Скачать
              </BaseButton>
            </div>
            <p class="secondary panel__value">{{ application.resume.filename }}</p>
            <p v-if="downloadError" class="field-error">{{ downloadError }}</p>
          </section>

          <section class="panel">
            <h3>Анкета кандидата</h3>
            <dl class="form-details">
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
                    :label="skillMap.get(skillId) ?? skillId.slice(0, 8)"
                  />
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <div v-else class="stack">
          <EmptyState
            v-if="!contestResults.length"
            title="Результатов контестов пока нет"
            description="Кандидат ещё не участвовал в контестах этой вакансии."
          />

          <template v-else>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Контест</th>
                    <th>Решено</th>
                    <th>Посылки</th>
                    <th>AI-оценка</th>
                    <th>Балл</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="result in contestResults" :key="result.contestId">
                    <td><strong>{{ result.contestName }}</strong></td>
                    <td>{{ result.tasksSolved }} / {{ result.totalTasks }}</td>
                    <td>{{ result.submissionsCount }}</td>
                    <td>{{ result.aiScoreAverage !== null ? result.aiScoreAverage.toFixed(1) : '—' }}</td>
                    <td><strong>{{ result.score.toFixed(1) }}</strong></td>
                    <td>
                      <BaseButton
                        size="sm"
                        :variant="selectedContestId === result.contestId ? 'primary' : 'secondary'"
                        @click="selectedContestId = result.contestId"
                      >
                        Решения
                      </BaseButton>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <section v-if="selectedContestId" class="stack-sm">
              <h3>Решения: {{ selectedContestName }}</h3>
              <p v-if="loadingSubmissions" class="muted">Загрузка посылок…</p>
              <p v-else-if="!submissions.length" class="muted">Посылок по этому контесту пока нет.</p>

              <div v-else class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Задача</th>
                      <th>Язык</th>
                      <th>#</th>
                      <th>Вердикт</th>
                      <th>AI</th>
                      <th>Время</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="sub in submissions" :key="sub.id">
                      <td>{{ taskNameById.get(sub.taskId) ?? `${sub.taskId.slice(0, 8)}…` }}</td>
                      <td>{{ sub.language.name }} {{ sub.language.version }}</td>
                      <td>#{{ sub.attempt }}</td>
                      <td>
                        <StatusBadge
                          v-if="sub.result?.verdict"
                          :tone="submissionVerdictTone[sub.result.verdict]"
                          :label="submissionVerdictLabel[sub.result.verdict]"
                        />
                        <StatusBadge
                          v-else
                          :tone="submissionStatusTone[sub.status]"
                          :label="submissionStatusLabel[sub.status]"
                        />
                      </td>
                      <td>{{ sub.aiScore !== null ? `${sub.aiScore}/100` : '—' }}</td>
                      <td class="muted">{{ formatDateTime(sub.submittedAt) }}</td>
                      <td>
                        <BaseButton
                          size="sm"
                          :variant="viewedSubmissionId === sub.id ? 'primary' : 'secondary'"
                          @click="toggleCode(sub.id)"
                        >
                          {{ viewedSubmissionId === sub.id ? 'Скрыть' : 'Код' }}
                        </BaseButton>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div v-if="viewedSubmissionId" class="code-box">
                <div class="code-box__header">
                  <strong>Исходный код посылки</strong>
                  <BaseButton size="sm" variant="ghost" @click="viewedSubmissionId = null">Скрыть</BaseButton>
                </div>
                <p v-if="sourceLoading" class="muted">Загрузка кода…</p>
                <pre v-else class="code-preview mono">{{ viewedSource || '(пусто)' }}</pre>
              </div>
            </section>
          </template>
        </div>
      </template>
    </div>

    <template #footer>
      <BaseButton
        v-if="entry && canSchedule"
        variant="secondary"
        @click="emit('schedule', entry.applicationId)"
      >
        Назначить интервью
      </BaseButton>
      <BaseButton
        v-if="entry"
        variant="secondary"
        :to="{ name: 'application-detail', params: { applicationId: entry.applicationId } }"
      >
        Страница отклика
      </BaseButton>
      <BaseButton variant="primary" @click="open = false">Закрыть</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.summary-bar {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  flex-wrap: wrap;
}

.modal-tabs {
  display: flex;
  gap: var(--space-s);
  flex-wrap: wrap;
}

.modal-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font: inherit;
  padding: 7px 14px;
  border-radius: var(--radius-m);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-s);
  font-weight: 500;
  cursor: pointer;
}

.modal-tab:hover {
  background: var(--color-surface-subtle);
}

.modal-tab[data-active='true'] {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 600;
}

.modal-tab__count {
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-subtle);
  font-size: var(--font-size-xs);
  font-weight: 600;
}

.modal-tab[data-active='true'] .modal-tab__count {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.panel {
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
}

.panel h3 {
  margin: 0 0 var(--space-s);
}

.panel__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  margin-bottom: var(--space-xs);
}

.panel__header h3 {
  margin: 0;
}

.panel__value {
  margin: 0;
  word-break: break-word;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-s);
}

.metric-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-s);
  padding: 8px 12px;
  border-radius: var(--radius-s);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-s);
}

.metric-box__label {
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .metrics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.form-details {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  margin: 0;
}

.form-details dt {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  margin-bottom: 2px;
}

.form-details dd {
  margin: 0;
  font-size: var(--font-size-s);
}

.pre-line {
  white-space: pre-line;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-m);
}

.code-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.code-box__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-s);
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
  max-height: 360px;
}
</style>
