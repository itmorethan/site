<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { ApplicationReview, ScoreMetrics } from '@/features/applications/types'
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

const METRIC_LABELS: { key: keyof ScoreMetrics; label: string }[] = [
  { key: 'motivation', label: 'Мотивация' },
  { key: 'softSkills', label: 'Soft skills' },
  { key: 'petProjects', label: 'Pet-проекты' },
  { key: 'jobExp', label: 'Опыт работы' },
  { key: 'hardSkills', label: 'Hard skills' },
  { key: 'workFormat', label: 'Формат работы' },
]

const { applicationId } = defineProps<{ applicationId: string }>()

const emit = defineEmits<{
  notify: [kind: 'success' | 'danger', message: string]
}>()

const { person } = useSession()
const isHr = computed(() => can.isHr(person.value))
const canDelete = computed(() => can.deleteApplicationReview(person.value))

const scoreQuery = useApplicationScore(() => applicationId)
const reviewsQuery = useApplicationReviews(() => applicationId)
const createMutation = useCreateApplicationReview(() => applicationId)
const updateMutation = useUpdateApplicationReview(() => applicationId)
const deleteMutation = useDeleteApplicationReview(() => applicationId)

const score = computed(() => scoreQuery.data.value ?? null)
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
  <BaseCard class="stack">
    <div class="section-header">
      <h2>HR-скоринг и оценки</h2>
      <BaseButton v-if="isHr && !showForm" size="sm" variant="primary" @click="openCreate">Добавить оценку</BaseButton>
    </div>

    <div v-if="score" class="score-bars">
      <div v-for="metric in METRIC_LABELS" :key="metric.key" class="score-bar">
        <div class="score-bar__top">
          <span>{{ metric.label }}</span>
          <strong>{{ score[metric.key] }} / 100</strong>
        </div>
        <div class="score-bar__track">
          <div class="score-bar__fill" :style="{ width: `${score[metric.key]}%` }" />
        </div>
      </div>
    </div>
    <p v-else class="muted">Итоговый скоринг появится после первой HR-оценки.</p>

    <div v-if="showForm" class="review-form-box">
      <h3>{{ editingReview ? 'Редактирование оценки' : 'Новая HR-оценка' }}</h3>
      <ScoreMetricsForm
        :initial="editingReview"
        :loading="saving"
        :submit-label="editingReview ? 'Обновить оценку' : 'Сохранить оценку'"
        @submit="onSubmit"
      >
        <template #actions>
          <BaseButton variant="secondary" :disabled="saving" @click="showForm = false">Отмена</BaseButton>
        </template>
      </ScoreMetricsForm>
    </div>

    <div v-if="reviews.length" class="stack-sm">
      <h3>Оценки рекрутеров ({{ reviews.length }})</h3>
      <div v-for="review in reviews" :key="review.id" class="review-item">
        <div class="review-item__top">
          <strong>{{ review.hr.name }}</strong>
          <div class="row">
            <BaseButton
              v-if="isHr && review.hr.id === person?.id"
              size="sm"
              variant="secondary"
              @click="openEdit(review)"
            >
              Изменить
            </BaseButton>
            <BaseButton v-if="canDelete" size="sm" variant="danger" @click="reviewToDelete = review">Удалить</BaseButton>
          </div>
        </div>
        <div class="review-metrics">
          <span v-for="metric in METRIC_LABELS" :key="metric.key" class="muted">
            {{ metric.label }}: <strong>{{ review[metric.key] }}</strong>
          </span>
        </div>
      </div>
    </div>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить оценку?"
      message="Эта HR-оценка будет удалена из заявки."
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </BaseCard>
</template>

<style scoped>
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
}

.section-header h2 {
  margin: 0;
}

.score-bars {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.score-bar {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--font-size-s);
}

.score-bar__top {
  display: flex;
  justify-content: space-between;
  gap: var(--space-s);
}

.score-bar__track {
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-subtle);
  overflow: hidden;
}

.score-bar__fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
}

.review-form-box {
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
}

.review-item {
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.review-item__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.review-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-s) var(--space-m);
}

@media (max-width: 640px) {
  .score-bars {
    grid-template-columns: 1fr;
  }
}
</style>
