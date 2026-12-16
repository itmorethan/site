<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import type { ApplicationContestResult, ScoreMetrics } from '@/features/applications/types'
import { SCORE_MAX, SCORE_METRICS, SCORE_STEP, averageScore } from '@/features/applications/metrics'
import ScoreSummary from './ScoreSummary.vue'
import { BaseButton, BaseStepper } from '@/shared/ui'

/**
 * HR scoring form: six metrics as steppers, the live score summary, actions pinned at the bottom.
 * Designed to fill a side-panel block; the #actions slot adds secondary/destructive actions to the footer row.
 */
const {
  initial = null,
  loading = false,
  submitLabel = 'Сохранить оценку',
  contestResults = [],
} = defineProps<{
  initial?: ScoreMetrics | null
  loading?: boolean
  submitLabel?: string
  contestResults?: ApplicationContestResult[]
}>()

const emit = defineEmits<{
  submit: [metrics: ScoreMetrics]
}>()

const form = reactive<ScoreMetrics>({
  motivation: 50,
  softSkills: 50,
  petProjects: 50,
  jobExp: 50,
  hardSkills: 50,
  workFormat: 50,
})

watch(
  () => initial,
  (val) => {
    if (!val) return
    for (const metric of SCORE_METRICS) form[metric.key] = val[metric.key]
  },
  { immediate: true },
)

const average = computed(() => averageScore(form))

function onSubmit() {
  emit('submit', { ...form })
}
</script>

<template>
  <form class="score-form" @submit.prevent="onSubmit">
    <div class="score-form__metrics">
      <BaseStepper
        v-for="metric in SCORE_METRICS"
        :key="metric.key"
        v-model="form[metric.key]"
        :label="metric.label"
        :min="0"
        :max="SCORE_MAX"
        :step="SCORE_STEP"
        inline
      />
    </div>

    <div class="score-form__summary">
      <ScoreSummary :hr-average="average" :contest-results="contestResults" />
    </div>

    <div class="panel-actions">
      <BaseButton variant="primary" type="submit" block :loading="loading">{{ submitLabel }}</BaseButton>
      <div v-if="$slots.actions" class="panel-actions__row">
        <slot name="actions" />
      </div>
    </div>
  </form>
</template>

<style scoped>
.score-form__metrics {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  padding: var(--space-m) var(--space-ml);
}

.score-form__summary {
  padding: var(--space-m) var(--space-ml);
  border-top: 1px solid var(--color-border);
}
</style>
