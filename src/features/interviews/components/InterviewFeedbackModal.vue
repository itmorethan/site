<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/shared/api/http'
import type { InterviewDecision } from '@/shared/api/types'
import { BaseButton, BaseInput, BaseModal, BaseSelect, BaseTextarea, StatusBadge, type SelectOption } from '@/shared/ui'
import { useInterviewFeedback, useSaveInterviewFeedback } from '@/features/interviews/queries'
import { interviewDecisionLabel, interviewDecisionTone } from '@/shared/utils/format'

const open = defineModel<boolean>('open', { default: false })

const { interviewId, canEdit = false } = defineProps<{
  interviewId: string | null
  canEdit?: boolean
}>()

const emit = defineEmits<{
  saved: []
}>()

const activeId = computed(() => (open.value ? interviewId : null))
const feedbackQuery = useInterviewFeedback(activeId)
const saveMutation = useSaveInterviewFeedback(activeId)

const feedback = computed(() => feedbackQuery.data.value ?? null)
const loading = computed(() => feedbackQuery.isPending.value)
const saving = computed(() => saveMutation.isPending.value)
const isNotFound = computed(() => feedbackQuery.error.value instanceof ApiError && feedbackQuery.error.value.status === 404)
const loadError = computed(() => {
  const err = feedbackQuery.error.value
  if (!err || isNotFound.value) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить фидбек'
})

const score = ref<number | string>(8)
const decision = ref<InterviewDecision>('HIRE')
const review = ref('')
const submitError = ref<string | null>(null)

const decisionOptions: SelectOption[] = [
  { value: 'HIRE', label: interviewDecisionLabel.HIRE },
  { value: 'NEXT_STAGE', label: interviewDecisionLabel.NEXT_STAGE },
  { value: 'NO_HIRE', label: interviewDecisionLabel.NO_HIRE },
]

watch(
  [feedback, open],
  ([val, isOpen]) => {
    if (!isOpen) return
    submitError.value = null
    if (val) {
      score.value = val.score
      decision.value = val.decision
      review.value = val.review
    } else {
      score.value = 8
      decision.value = 'HIRE'
      review.value = ''
    }
  },
  { immediate: true },
)

async function submit() {
  submitError.value = null
  const numScore = Number(score.value)
  if (!review.value.trim()) {
    submitError.value = 'Напишите отзыв по итогам интервью'
    return
  }
  if (numScore < 1 || numScore > 10) {
    submitError.value = 'Оценка должна быть от 1 до 10'
    return
  }
  try {
    await saveMutation.mutateAsync({
      review: review.value.trim(),
      score: numScore,
      decision: decision.value,
    })
    open.value = false
    emit('saved')
  } catch (e) {
    submitError.value = e instanceof ApiError ? e.message : 'Не удалось сохранить фидбек'
  }
}
</script>

<template>
  <BaseModal v-model:open="open" title="Фидбек по интервью" size="md">
    <p v-if="loading" class="muted">Загрузка…</p>
    <p v-else-if="loadError" class="field-error">{{ loadError }}</p>

    <template v-else-if="canEdit">
      <form id="interview-feedback-form" class="stack" @submit.prevent="submit">
        <div class="feedback-grid">
          <BaseInput v-model="score" label="Оценка (1–10)" type="number" min="1" max="10" required />
          <BaseSelect v-model="decision" label="Решение" :options="decisionOptions" required />
        </div>
        <BaseTextarea
          v-model="review"
          label="Отзыв по итогам собеседования"
          placeholder="Сильные стороны, пробелы, качество кода и коммуникации"
          :rows="6"
          required
        />
        <p v-if="submitError" class="field-error">{{ submitError }}</p>
      </form>
    </template>

    <template v-else>
      <div v-if="feedback" class="stack">
        <div class="row">
          <StatusBadge :tone="interviewDecisionTone[feedback.decision]" :label="interviewDecisionLabel[feedback.decision]" />
          <StatusBadge tone="neutral" :label="`Оценка: ${feedback.score} / 10`" />
        </div>
        <p class="pre-line">{{ feedback.review }}</p>
      </div>
      <p v-else class="muted">Фидбек по этому интервью ещё не оставлен.</p>
    </template>

    <template #footer>
      <BaseButton variant="secondary" :disabled="saving" @click="open = false">Закрыть</BaseButton>
      <BaseButton v-if="canEdit && !loading" variant="primary" type="submit" form="interview-feedback-form" :loading="saving">
        Сохранить фидбек
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.feedback-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.pre-line {
  white-space: pre-line;
}

@media (max-width: 640px) {
  .feedback-grid {
    grid-template-columns: 1fr;
  }
}
</style>
