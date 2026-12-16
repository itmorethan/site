<script setup lang="ts">
import { computed } from 'vue'
import type { ApplicationContestResult } from '@/features/applications/types'
import { SCORE_MAX } from '@/features/applications/metrics'
import { ScoreRing } from '@/shared/ui'

/**
 * Signature block: the big score ring with the breakdown beside it.
 * The ring shows the HR average; contests are listed as solved/total with their score.
 */
const { hrAverage, contestResults = [], title = 'Средняя оценка HR' } = defineProps<{
  hrAverage: number | null
  contestResults?: ApplicationContestResult[]
  title?: string
}>()

const hrText = computed(() => (hrAverage === null ? '—' : hrAverage.toFixed(1)))
</script>

<template>
  <div class="score-summary">
    <ScoreRing :value="hrAverage" :max="SCORE_MAX" size="lg" tone="accent" caption="из 100" :decimals="1" />
    <div class="score-summary__split">
      <div class="score-summary__title">{{ title }}</div>
      <div class="score-summary__row">
        <span>Метрики HR</span>
        <b>{{ hrText }}</b>
        <span class="score-summary__bar"><i :style="{ width: `${hrAverage ?? 0}%` }" /></span>
      </div>
      <div v-for="result in contestResults" :key="result.contestId" class="score-summary__row">
        <span class="score-summary__label" :title="result.contestName">Контест · {{ result.contestName }}</span>
        <b>{{ result.tasksSolved }}/{{ result.totalTasks }}</b>
        <span class="score-summary__bar score-summary__bar--contest">
          <i :style="{ width: `${result.totalTasks ? (result.tasksSolved / result.totalTasks) * 100 : 0}%` }" />
        </span>
      </div>
      <p v-if="!contestResults.length" class="score-summary__note">Контест ещё не пройден.</p>
    </div>
  </div>
</template>

<style scoped>
.score-summary {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  gap: var(--space-ml);
  align-items: center;
}

.score-summary__split {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-width: 0;
}

.score-summary__title {
  font: var(--font-weight-semibold) var(--font-size-m) / var(--line-height-s) var(--font-display);
}

.score-summary__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-xs) var(--space-s);
  font-size: var(--font-size-s);
  line-height: var(--line-height-xs);
}

.score-summary__row b {
  font-variant-numeric: tabular-nums;
}

.score-summary__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.score-summary__bar {
  grid-column: 1 / -1;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--color-ring-track);
  overflow: hidden;
}

.score-summary__bar i {
  display: block;
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  transition: width var(--duration-slow) var(--ease-out);
}

.score-summary__bar--contest i {
  background: var(--color-process-strong);
}

.score-summary__note {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-muted);
}
</style>
