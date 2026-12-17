<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { Application, ScoreMetrics } from '@/features/applications/types'
import ApplicationResumeCard from '@/features/applications/components/ApplicationResumeCard.vue'
import ScoreMetricsForm from '@/features/applications/components/ScoreMetricsForm.vue'
import {
  BaseButton,
  BaseCard,
  ConfirmModal,
  EmptyState,
  PageHeader,
  SkillTag,
  StatusBadge,
} from '@/shared/ui'
import {
  useCreateApplicationReview,
  useTakeNextApplication,
  useUpdateApplicationStatus,
} from '@/features/applications/queries'
import { useSkills } from '@/features/catalogs/queries'
import { useNotifications } from '@/shared/composables/useNotifications'
import { useVacancy } from '@/features/vacancies/queries'
import { applicationStatusLabel, applicationStatusTone, formatSalary, workFormatLabel } from '@/shared/utils/format'

const { show, notifyError } = useNotifications()
const skillsQuery = useSkills()
const skillMap = computed(() => new Map((skillsQuery.data.value ?? []).map((s) => [s.id, s.name])))

const currentApp = ref<Application | null>(null)
const queueEmpty = ref(false)
const rejectOpen = ref(false)

const vacancyQuery = useVacancy(() => currentApp.value?.vacancyId ?? '')
const vacancy = computed(() => vacancyQuery.data.value ?? null)

const takeNextMutation = useTakeNextApplication()
const createReviewMutation = useCreateApplicationReview(() => currentApp.value?.id ?? '')
const statusMutation = useUpdateApplicationStatus(() => currentApp.value?.id ?? '')

const taking = computed(() => takeNextMutation.isPending.value)
const savingReview = computed(() => createReviewMutation.isPending.value)
const rejecting = computed(() => statusMutation.isPending.value)
const shortId = computed(() => currentApp.value?.id.slice(0, 8) ?? '')

const subtitle = computed(() => {
  if (!vacancy.value) return undefined
  const parts = [vacancy.value.company.name, formatSalary(vacancy.value.salaryFrom, vacancy.value.salaryTo)]
  if (vacancy.value.city) parts.push(vacancy.value.city)
  return parts.join(' · ')
})

async function takeNext() {
  queueEmpty.value = false
  try {
    const next = await takeNextMutation.mutateAsync()
    currentApp.value = next ?? null
    queueEmpty.value = !next
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      currentApp.value = null
      queueEmpty.value = true
    } else {
      notifyError(e, 'Не удалось получить отклик из очереди. Проверьте соединение и попробуйте ещё раз.')
    }
  }
}

async function saveReview(metrics: ScoreMetrics, goNext: boolean) {
  if (!currentApp.value) return
  try {
    await createReviewMutation.mutateAsync(metrics)
    show('success', `Оценка по отклику № ${shortId.value} сохранена`)
    currentApp.value = null
    if (goNext) await takeNext()
  } catch (e) {
    notifyError(e, 'Не удалось сохранить оценку. Данные формы не потеряны, попробуйте ещё раз.')
  }
}

async function reject() {
  if (!currentApp.value) return
  try {
    await statusMutation.mutateAsync('REJECTED')
    show('success', `Отклик № ${shortId.value} отклонён`)
    rejectOpen.value = false
    currentApp.value = null
    await takeNext()
  } catch (e) {
    notifyError(e, 'Не удалось отклонить отклик')
  }
}
</script>

<template>
  <div class="page">
    <template v-if="!currentApp">
      <PageHeader
        title="Поток кандидатов"
        subtitle="Берите следующий отклик из очереди, изучайте анкету и контест, выставляйте оценку."
      />
      <EmptyState
        v-if="queueEmpty"
        icon="checkCircle"
        title="Очередь пуста"
        description="Новых неразобранных откликов сейчас нет. Загляните позже или откройте базу кандидатов."
      >
        <template #actions>
          <BaseButton variant="primary" icon="refresh" :loading="taking" @click="takeNext">Проверить снова</BaseButton>
          <BaseButton variant="secondary" :to="{ name: 'applications' }">База кандидатов</BaseButton>
        </template>
      </EmptyState>
      <EmptyState
        v-else
        icon="flow"
        title="Готовы начать?"
        description="Отклик закрепится за вами, пока вы его не оцените."
      >
        <template #actions>
          <BaseButton variant="primary" :loading="taking" @click="takeNext">Взять отклик из очереди</BaseButton>
        </template>
      </EmptyState>
    </template>

    <div v-else class="work">
      <div class="work__main">
        <PageHeader
          :title="vacancy?.title ?? `Отклик № ${shortId}`"
          :subtitle="subtitle"
          :crumbs="[{ label: 'Поток кандидатов' }, { label: `Отклик № ${shortId}` }]"
        >
          <template #actions>
            <BaseButton
              variant="secondary"
              icon-right="external"
              :to="{ name: 'application-detail', params: { applicationId: currentApp.id } }"
            >
              Карточка отклика
            </BaseButton>
          </template>
        </PageHeader>

        <BaseCard title="Анкета">
          <template #actions>
            <StatusBadge
              :tone="applicationStatusTone[currentApp.status]"
              :label="applicationStatusLabel[currentApp.status]"
            />
          </template>
          <dl class="facts">
            <dt>Учебное заведение</dt>
            <dd>{{ currentApp.form.university || 'Не указано' }}</dd>
            <dt>Формат работы</dt>
            <dd>{{ currentApp.form.workFormat ? workFormatLabel[currentApp.form.workFormat] : 'Не указан' }}</dd>
            <dt>Опыт работы</dt>
            <dd class="pre-line">{{ currentApp.form.jobExp || 'Не указан' }}</dd>
            <dt>Мотивация</dt>
            <dd class="pre-line">{{ currentApp.form.motivation || 'Не указана' }}</dd>
            <dt>Pet-проекты</dt>
            <dd class="pre-line">{{ currentApp.form.petProjects || 'Не указаны' }}</dd>
            <template v-if="currentApp.form.skillIds.length">
              <dt>Навыки</dt>
              <dd class="chips">
                <SkillTag
                  v-for="skillId in currentApp.form.skillIds"
                  :key="skillId"
                  :label="skillMap.get(skillId) ?? skillId"
                />
              </dd>
            </template>
          </dl>
        </BaseCard>

        <ApplicationResumeCard
          :application-id="currentApp.id"
          :resume="currentApp.resume"
          :can-download="true"
          :can-edit="false"
        />

        <BaseCard v-if="currentApp.contestResults.length" title="Результаты контестов" padding="none">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Контест</th>
                  <th class="num">Решено</th>
                  <th class="num">Посылки</th>
                  <th class="num">AI-оценка</th>
                  <th class="num">Балл</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="result in currentApp.contestResults" :key="result.contestId">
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
        <BaseCard v-else title="Результаты контестов">
          <p class="muted">Кандидат ещё не проходил контест по этой вакансии.</p>
        </BaseCard>
      </div>

      <aside class="work__side">
        <BaseCard title="Оценка кандидата" meta="от 0 до 100" padding="none">
          <ScoreMetricsForm
            :key="currentApp.id"
            :loading="savingReview"
            :contest-results="currentApp.contestResults"
            submit-label="Сохранить и перейти к следующему"
            @submit="(metrics) => saveReview(metrics, true)"
          >
            <template #actions>
              <BaseButton size="sm" variant="danger" icon="x" @click="rejectOpen = true">Отклонить</BaseButton>
              <span class="muted">Сохранение откроет следующий отклик</span>
            </template>
          </ScoreMetricsForm>
        </BaseCard>
      </aside>
    </div>

    <ConfirmModal
      v-model:open="rejectOpen"
      title="Отклонить отклик?"
      :message="`Отклик № ${shortId}${vacancy ? ` на вакансию «${vacancy.title}»` : ''} получит статус «Отказ». Кандидат увидит это в разделе «Мои отклики».`"
      confirm-label="Отклонить"
      danger
      :loading="rejecting"
      @confirm="reject"
    />
  </div>
</template>
