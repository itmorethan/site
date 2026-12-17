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
import { BaseButton, BaseCard, EmptyState, PageHeader } from '@/shared/ui'
import { formatSalary } from '@/shared/utils/format'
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

const shortId = computed(() => application.value?.id.slice(0, 8) ?? '')
const subtitle = computed(() => {
  if (!vacancy.value) return undefined
  const parts = [vacancy.value.company.name, formatSalary(vacancy.value.salaryFrom, vacancy.value.salaryTo)]
  if (vacancy.value.city) parts.push(vacancy.value.city)
  return parts.join(' · ')
})
const crumbs = computed(() => [
  { label: can.isCandidate(person.value) ? 'Мои отклики' : 'Отклики', to: { name: 'applications' } },
  { label: `Отклик № ${shortId.value}` },
])
</script>

<template>
  <div class="page">
    <EmptyState v-if="errorMessage" tone="danger" title="Не удалось открыть отклик" :description="errorMessage">
      <template #actions>
        <BaseButton variant="secondary" icon="arrowLeft" :to="{ name: 'applications' }">К откликам</BaseButton>
      </template>
    </EmptyState>
    <template v-else-if="loading">
      <PageHeader title="Отклик" subtitle="Загружаем данные отклика…" />
      <BaseCard><span class="skeleton" style="width: 60%" /></BaseCard>
    </template>

    <div v-else-if="application" :class="canViewScoring ? 'work' : 'stack'">
      <div class="work__main">
        <PageHeader :title="vacancy?.title ?? `Отклик № ${shortId}`" :subtitle="subtitle" :crumbs="crumbs">
          <template #actions>
            <BaseButton
              variant="secondary"
              icon-right="external"
              :to="{ name: 'vacancy-detail', params: { vacancyId: application.vacancyId } }"
            >
              Вакансия
            </BaseButton>
          </template>
        </PageHeader>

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

        <BaseCard v-if="application.contestResults.length" title="Результаты контестов" padding="none">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Контест</th>
                  <th class="num">Решено задач</th>
                  <th class="num">Посылки</th>
                  <th class="num">Средняя AI-оценка</th>
                  <th class="num">Итоговый балл</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="result in application.contestResults" :key="result.contestId">
                  <td>
                    <RouterLink :to="{ name: 'contest-solve', params: { contestId: result.contestId } }">
                      <strong>{{ result.contestName }}</strong>
                    </RouterLink>
                  </td>
                  <td class="num">{{ result.tasksSolved }} / {{ result.totalTasks }}</td>
                  <td class="num">{{ result.submissionsCount }}</td>
                  <td class="num">{{ result.aiScoreAverage !== null ? result.aiScoreAverage.toFixed(1) : '—' }}</td>
                  <td class="num"><strong>{{ result.score.toFixed(1) }}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </BaseCard>
      </div>

      <aside v-if="canViewScoring" class="work__side">
        <ApplicationScoringCard
          :application-id="application.id"
          :contest-results="application.contestResults"
          @notify="(kind, msg) => show(kind, msg)"
        />
      </aside>
    </div>
  </div>
</template>
