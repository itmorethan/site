<script setup lang="ts">
import { computed } from 'vue'
import { can } from '@/app/permissions'
import ApplicationFormCard from '@/features/applications/components/ApplicationFormCard.vue'
import ApplicationHeaderCard from '@/features/applications/components/ApplicationHeaderCard.vue'
import ApplicationResumeCard from '@/features/applications/components/ApplicationResumeCard.vue'
import ApplicationScoringCard from '@/features/applications/components/ApplicationScoringCard.vue'
import { useApplication } from '@/features/applications/queries'
import { useSession } from '@/features/auth/useSession'
import { useSkills } from '@/features/catalogs/queries'
import { useVacancy } from '@/features/vacancies/queries'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, EmptyState } from '@/shared/ui'
import { getErrorMessage } from '@/shared/utils/errors'

const { applicationId } = defineProps<{ applicationId: string }>()

const { person } = useSession()
const { show } = useNotifications()

const applicationQuery = useApplication(() => applicationId)
const application = computed(() => applicationQuery.data.value ?? null)
const loading = computed(() => applicationQuery.isPending.value)
const errorMessage = computed(() => {
  const err = applicationQuery.error.value
  return err ? getErrorMessage(err, 'Не удалось загрузить отклик') : null
})

const vacancyQuery = useVacancy(() => application.value?.vacancyId ?? '')
const vacancy = computed(() => vacancyQuery.data.value ?? null)

const skillsQuery = useSkills()
const allSkills = computed(() => skillsQuery.data.value ?? [])

const isFinalStatus = computed(() => application.value?.status === 'OFFER' || application.value?.status === 'REJECTED')
const canDownloadResume = computed(() => can.downloadApplicationResume(person.value))
const canEditResumeAndForm = computed(
  () => can.isAdmin(person.value) || (can.isCandidate(person.value) && !isFinalStatus.value),
)
const canViewScoring = computed(() => can.viewApplicationScoring(person.value))
const canChangeStatus = computed(() => can.changeApplicationStatus(person.value))
const canHire = computed(() => can.hireCandidate(person.value))
const canScheduleInterview = computed(() => can.scheduleInterview(person.value) && !isFinalStatus.value)
</script>

<template>
  <div class="page">
    <div class="back-link">
      <RouterLink :to="{ name: 'applications' }">← К списку откликов</RouterLink>
    </div>

    <EmptyState v-if="errorMessage" tone="danger" title="Не удалось открыть отклик" :description="errorMessage">
      <template #actions>
        <BaseButton variant="secondary" :to="{ name: 'applications' }">К откликам</BaseButton>
      </template>
    </EmptyState>
    <EmptyState v-else-if="loading" title="Загрузка отклика…" />

    <div v-else-if="application" class="stack">
      <ApplicationHeaderCard
        :application="application"
        :vacancy="vacancy"
        :can-change-status="canChangeStatus"
        :can-schedule-interview="canScheduleInterview"
        :can-hire="canHire"
      />

      <ApplicationResumeCard
        :application-id="application.id"
        :resume="application.resume"
        :can-download="canDownloadResume"
        :can-edit="canEditResumeAndForm"
      />

      <ApplicationFormCard
        :application-id="application.id"
        :form="application.form"
        :all-skills="allSkills"
        :can-edit="canEditResumeAndForm"
      />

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
  padding: var(--space-l) var(--space-l) var(--space-s);
}

.table-card__header h2 {
  margin: 0;
}
</style>
