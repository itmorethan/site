<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { ApplicationContestResult, ApplicationReview, ScoreMetrics } from '@/features/applications/types'
import { SCORE_METRICS, averageScore } from '@/features/applications/metrics'
import ScoreSummary from './ScoreSummary.vue'
import ScoreMetricsForm from './ScoreMetricsForm.vue'
import { BaseButton, BaseCard, ConfirmModal } from '@/shared/ui'
import {
  useApplicationReviews,
  useApplicationScore,
  useCreateApplicationReview,
  useDeleteApplicationReview,
  useUpdateApplicationReview,
} from '@/features/applications/queries'
import { useSession } from '@/features/auth/useSession'
import { can } from '@/app/permissions'

const { applicationId, contestResults = [] } = defineProps<{
  applicationId: string
  contestResults?: ApplicationContestResult[]
}>()

const emit = defineEmits<{
  notify: [kind: 'success' | 'danger', message: string]
}>()

const METRIC_LABELS = SCORE_METRICS

const { person } = useSession()
const isHr = computed(() => can.isHr(person.value))
const canDelete = computed(() => can.deleteApplicationReview(person.value))

const scoreQuery = useApplicationScore(() => applicationId)
const reviewsQuery = useApplicationReviews(() => applicationId)
const createMutation = useCreateApplicationReview(() => applicationId)
const updateMutation = useUpdateApplicationReview(() => applicationId)
const deleteMutation = useDeleteApplicationReview(() => applicationId)

const score = computed(() => scoreQuery.data.value ?? null)
const average = computed(() => averageScore(score.value))
const reviews = computed(() => reviewsQuery.data.value ?? [])
const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)

const showForm = ref(false)
const editingReview = ref<ApplicationReview | null>(null)
const reviewToDelete = ref<ApplicationReview | null>(null)

const deleteModalOpen = computed({
  get: () => reviewToDelete.value !== null,
  set: (value: boolean) => {
    if (!value) reviewToDelete.value = null
  },
})

function openCreate() {
  editingReview.value = null
  showForm.value = true
}

function openEdit(review: ApplicationReview) {
  editingReview.value = review
  showForm.value = true
}

async function onSubmit(metrics: ScoreMetrics) {
  try {
    if (editingReview.value) {
      await updateMutation.mutateAsync({ responseId: editingReview.value.id, body: metrics })
      emit('notify', 'success', 'HR-оценка обновлена')
    } else {
      await createMutation.mutateAsync(metrics)
      emit('notify', 'success', 'HR-оценка добавлена')
    }
    showForm.value = false
    editingReview.value = null
  } catch (e) {
    emit('notify', 'danger', e instanceof ApiError ? e.message : 'Не удалось сохранить оценку')
  }
}

async function confirmDelete() {
  if (!reviewToDelete.value) return
  try {
    await deleteMutation.mutateAsync(reviewToDelete.value.id)
    reviewToDelete.value = null
    emit('notify', 'success', 'Оценка удалена')
  } catch (e) {
    emit('notify', 'danger', e instanceof ApiError ? e.message : 'Не удалось удалить оценку')
  }
}
</script>

<template>
  <BaseCard title="HR-оценка" :meta="reviews.length ? `оценок: ${reviews.length}` : undefined" padding="none">
    <template v-if="isHr && !showForm" #actions>
      <BaseButton size="sm" variant="secondary" icon="plus" @click="openCreate">Оценить</BaseButton>
    </template>

    <template v-if="showForm">
      <div class="scoring__form-title">{{ editingReview ? 'Изменение оценки' : 'Новая оценка' }}</div>
      <ScoreMetricsForm
        :initial="editingReview"
        :loading="saving"
        :contest-results="contestResults"
        :submit-label="editingReview ? 'Сохранить изменения' : 'Сохранить оценку'"
        @submit="onSubmit"
      >
        <template #actions>
          <BaseButton size="sm" variant="tertiary" :disabled="saving" @click="showForm = false">Отмена</BaseButton>
        </template>
      </ScoreMetricsForm>
    </template>

    <template v-else>
      <div class="scoring__section">
        <ScoreSummary :hr-average="average" :contest-results="contestResults" title="Итоговая оценка HR" />
      </div>

      <div v-if="score" class="scoring__section scoring__bars">
        <div v-for="metric in METRIC_LABELS" :key="metric.key" class="scoring__bar">
          <span>{{ metric.label }}</span>
          <b>{{ score[metric.key] }}</b>
          <span class="scoring__track"><i :style="{ width: `${score[metric.key]}%` }" /></span>
        </div>
      </div>
      <p v-else class="scoring__section muted">Итоговая оценка появится после первой HR-оценки.</p>

      <div v-for="review in reviews" :key="review.id" class="scoring__section scoring__review">
        <div class="scoring__review-top">
          <strong>{{ review.hr.name }}</strong>
          <div class="row">
            <BaseButton
              v-if="isHr && review.hr.id === person?.id"
              size="sm"
              variant="tertiary"
              icon="edit"
              @click="openEdit(review)"
            >
              Изменить
            </BaseButton>
            <BaseButton v-if="canDelete" size="sm" variant="danger" icon="trash" @click="reviewToDelete = review">
              Удалить
            </BaseButton>
          </div>
        </div>
        <div class="scoring__review-metrics">
          <span v-for="metric in METRIC_LABELS" :key="metric.key">
            {{ metric.label }} <b>{{ review[metric.key] }}</b>
          </span>
        </div>
      </div>
    </template>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить оценку?"
      message="Оценка рекрутера будет удалена из отклика, итоговая оценка пересчитается."
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </BaseCard>
</template>

<style scoped>
.scoring__section {
  padding: var(--space-m) var(--space-ml);
}

.scoring__section + .scoring__section {
  border-top: 1px solid var(--color-border);
}

.scoring__form-title {
  padding: var(--space-m) var(--space-ml) 0;
  font: var(--font-weight-semibold) var(--font-size-m) / var(--line-height-s) var(--font-display);
}

.scoring__bars {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.scoring__bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-xs) var(--space-s);
  font-size: var(--font-size-s);
  line-height: var(--line-height-xs);
}

.scoring__bar b {
  font-variant-numeric: tabular-nums;
}

.scoring__track {
  grid-column: 1 / -1;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--color-ring-track);
  overflow: hidden;
}

.scoring__track i {
  display: block;
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
}

.scoring__review {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.scoring__review-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-s);
  flex-wrap: wrap;
}

.scoring__review-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-m);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-secondary);
}

.scoring__review-metrics b {
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
</style>
