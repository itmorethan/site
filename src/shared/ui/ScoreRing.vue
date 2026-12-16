<script setup lang="ts">
import { computed } from 'vue'

/**
 * Score ring from the my.itmo grade book.
 * sm (36px, 3px stroke) — table cells; lg (120px, 8px stroke) — the main score of a screen.
 * Tone `auto` colors by share of max: ≥ 80% success, ≥ 50% warning, else danger. Use `accent` for neutral
 * aggregates such as the recommended score, where high/low is not good/bad by itself.
 */
const {
  value,
  max = 100,
  size = 'sm',
  tone = 'auto',
  caption = undefined,
  decimals = 0,
} = defineProps<{
  value: number | null
  max?: number
  size?: 'sm' | 'lg'
  tone?: 'auto' | 'accent' | 'success' | 'warning' | 'danger'
  /** Text under the number in the lg ring, e.g. «из 100». */
  caption?: string
  decimals?: number
}>()

const geometry = computed(() =>
  size === 'lg' ? { box: 120, r: 54, stroke: 8 } : { box: 36, r: 15, stroke: 3 },
)
const circumference = computed(() => 2 * Math.PI * geometry.value.r)
const ratio = computed(() => (value === null || max <= 0 ? 0 : Math.min(1, Math.max(0, value / max))))
const offset = computed(() => circumference.value * (1 - ratio.value))

const resolvedTone = computed(() => {
  if (tone !== 'auto') return tone
  if (value === null) return 'accent'
  if (ratio.value >= 0.8) return 'success'
  if (ratio.value >= 0.5) return 'warning'
  return 'danger'
})

const text = computed(() => (value === null ? '—' : value.toFixed(decimals)))
</script>

<template>
  <span
    class="ui-ring"
    :data-size="size"
    :data-tone="resolvedTone"
    role="img"
    :aria-label="value === null ? 'Нет оценки' : `${text} из ${max}`"
  >
    <svg :viewBox="`0 0 ${geometry.box} ${geometry.box}`" aria-hidden="true">
      <circle
        class="ui-ring__track"
        :cx="geometry.box / 2"
        :cy="geometry.box / 2"
        :r="geometry.r"
        :stroke-width="geometry.stroke"
      />
      <circle
        class="ui-ring__value"
        :cx="geometry.box / 2"
        :cy="geometry.box / 2"
        :r="geometry.r"
        :stroke-width="geometry.stroke"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="offset"
      />
    </svg>
    <span class="ui-ring__label" aria-hidden="true">
      <b>{{ text }}</b>
      <small v-if="size === 'lg' && caption">{{ caption }}</small>
    </span>
  </span>
</template>

<style scoped>
.ui-ring {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
}

.ui-ring[data-size='sm'] {
  width: 36px;
  height: 36px;
}

.ui-ring[data-size='lg'] {
  width: 120px;
  height: 120px;
}

.ui-ring svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ui-ring circle {
  fill: none;
}

.ui-ring__track {
  stroke: var(--color-ring-track);
}

.ui-ring__value {
  stroke-linecap: round;
  transition: stroke-dashoffset var(--duration-slow) var(--ease-out);
}

.ui-ring[data-tone='accent'] .ui-ring__value {
  stroke: var(--color-primary);
}
.ui-ring[data-tone='success'] .ui-ring__value {
  stroke: var(--color-success-strong);
}
.ui-ring[data-tone='warning'] .ui-ring__value {
  stroke: var(--color-warning-strong);
}
.ui-ring[data-tone='danger'] .ui-ring__value {
  stroke: var(--color-danger-strong);
}

.ui-ring__label {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  font-variant-numeric: tabular-nums;
}

.ui-ring[data-size='sm'] b {
  font: var(--font-weight-bold) var(--font-size-2xs) / 1 var(--font-sans);
}

.ui-ring[data-size='lg'] b {
  font: var(--font-weight-bold) var(--font-size-score) / 36px var(--font-display);
  letter-spacing: -0.02em;
}

.ui-ring small {
  font-size: var(--font-size-xs);
  line-height: 16px;
  color: var(--color-text-muted);
}
</style>
