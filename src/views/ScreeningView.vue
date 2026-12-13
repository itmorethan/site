<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { Application, ScoreMetrics } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import ScoreMetricsForm from '@/components/ScoreMetricsForm.vue'
import { BaseButton, BaseCard, EmptyState, SkillTag, StatusBadge } from '@/components/ui'
import { useCreateApplicationReview, useTakeNextApplication } from '@/composables/useApplications'
import { useBanners } from '@/composables/useBanners'
import { useSkills } from '@/composables/useCatalogs'
import { useVacancy } from '@/composables/useVacancies'
import { applicationStatusLabel, applicationStatusTone, formatSalary, workFormatLabel } from '@/utils/format'

const { banners, show, dismiss } = useBanners()
const skillsQuery = useSkills()
const skillMap = computed(() => new Map((skillsQuery.data.value ?? []).map((s) => [s.id, s.name])))

const currentApp = ref<Application | null>(null)
const queueEmpty = ref(false)

const vacancyQuery = useVacancy(() => currentApp.value?.vacancyId ?? '')
const vacancy = computed(() => vacancyQuery.data.value ?? null)

const takeNextMutation = useTakeNextApplication()
const createReviewMutation = useCreateApplicationReview(() => currentApp.value?.id ?? '')

const taking = computed(() => takeNextMutation.isPending.value)
const savingReview = computed(() => createReviewMutation.isPending.value)

async function takeNext() {
  queueEmpty.value = false
  try {
    const next = await takeNextMutation.mutateAsync()
    if (!next) {
      currentApp.value = null
      queueEmpty.value = true
      return
    }
    currentApp.value = next
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      currentApp.value = null
      queueEmpty.value = true
    } else {
      show('danger', e instanceof ApiError ? e.message : 'Не удалось получить заявку из очереди')
    }
  }
}

async function submitReview(metrics: ScoreMetrics) {
  if (!currentApp.value) return
  try {
    await createReviewMutation.mutateAsync(metrics)
    show('success', `Оценка по отклику #${currentApp.value.id.slice(0, 8)} сохранена`)
    currentApp.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить оценку')
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1>Очередь скрининга HR</h1>
        <p class="muted subtitle">Берите следующую заявку из очереди, изучайте анкету и выставляйте скоринг.</p>
      </div>
      <BaseButton variant="primary" :loading="taking" @click="takeNext">
        {{ currentApp ? 'Взять следующую заявку' : 'Взять заявку из очереди' }}
      </BaseButton>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <EmptyState
      v-if="queueEmpty"
      title="Очередь скрининга пуста"
      description="Новых неразобранных заявок сейчас нет. Попробуйте проверить позже или перейдите к списку всех откликов."
    >
      <template #actions>
        <BaseButton variant="primary" :loading="taking" @click="takeNext">Проверить снова</BaseButton>
        <BaseButton variant="secondary" :to="{ name: 'applications' }">Все отклики</BaseButton>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="!currentApp"
      title="Готовы начать скрининг?"
      description="Нажмите кнопку ниже, чтобы зарезервировать следующую заявку кандидата."
    >
      <template #actions>
        <BaseButton variant="primary" :loading="taking" @click="takeNext">Взять заявку</BaseButton>
      </template>
    </EmptyState>

    <div v-else class="stack">
      <BaseCard padding="lg">
        <div class="card-top">
          <div>
            <h2>{{ vacancy?.title ?? `Отклик #${currentApp.id.slice(0, 8)}` }}</h2>
            <div v-if="vacancy" class="muted">{{ vacancy.company.name }} · {{ formatSalary(vacancy.salary) }}</div>
          </div>
          <div class="row">
            <StatusBadge
              :tone="applicationStatusTone[currentApp.status]"
              :label="applicationStatusLabel[currentApp.status]"
            />
            <BaseButton
              size="sm"
              variant="secondary"
              :to="{ name: 'application-detail', params: { applicationId: currentApp.id } }"
            >
              Открыть карточку
            </BaseButton>
          </div>
        </div>

        <dl class="details">
          <div>
            <dt>Резюме</dt>
            <dd>{{ currentApp.resume.filename }}</dd>
          </div>
          <div>
            <dt>Учебное заведение</dt>
            <dd>{{ currentApp.form.university || 'Не указано' }}</dd>
          </div>
          <div>
            <dt>Формат работы</dt>
            <dd>{{ currentApp.form.workFormat ? workFormatLabel[currentApp.form.workFormat] : 'Не указан' }}</dd>
          </div>
          <div>
            <dt>Мотивация</dt>
            <dd class="pre-line">{{ currentApp.form.motivation || 'Не указана' }}</dd>
          </div>
          <div>
            <dt>Опыт работы</dt>
            <dd class="pre-line">{{ currentApp.form.jobExp || 'Не указан' }}</dd>
          </div>
          <div>
            <dt>Pet-проекты</dt>
            <dd class="pre-line">{{ currentApp.form.petProjects || 'Не указаны' }}</dd>
          </div>
          <div v-if="currentApp.form.skillIds.length">
            <dt>Навыки</dt>
            <dd class="skills-wrap">
              <SkillTag
                v-for="skillId in currentApp.form.skillIds"
                :key="skillId"
                :label="skillMap.get(skillId) ?? skillId"
              />
            </dd>
          </div>
        </dl>
      </BaseCard>

      <BaseCard padding="lg">
        <h2>Оценка анкеты (0–100)</h2>
        <ScoreMetricsForm
          :loading="savingReview"
          submit-label="Сохранить оценку"
          @submit="submitReview"
        />
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.subtitle {
  margin: var(--space-xs) 0 0;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
  margin-bottom: var(--space-m);
}

.card-top h2 {
  margin: 0 0 var(--space-xs);
}

.details {
  display: grid;
  gap: var(--space-m);
  margin: 0;
}

.details dt {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--color-text-muted);
  margin-bottom: var(--space-xs);
}

.details dd {
  margin: 0;
}

.pre-line {
  white-space: pre-line;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
