<script setup lang="ts">
import { reactive, watch } from 'vue'
import type { ScoreMetrics } from '@/features/applications/types'
import { BaseButton } from '@/shared/ui'

const METRIC_FIELDS: { key: keyof ScoreMetrics; label: string }[] = [
  { key: 'motivation', label: 'Мотивация' },
  { key: 'softSkills', label: 'Soft skills' },
  { key: 'petProjects', label: 'Pet-проекты' },
  { key: 'jobExp', label: 'Опыт работы' },
  { key: 'hardSkills', label: 'Hard skills' },
  { key: 'workFormat', label: 'Совпадение по формату' },
]

const {
  initial = null,
  loading = false,
  submitLabel = 'Сохранить оценку',
} = defineProps<{
  initial?: ScoreMetrics | null
  loading?: boolean
  submitLabel?: string
}>()

const emit = defineEmits<{
  submit: [metrics: ScoreMetrics]
  cancel: []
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
    form.motivation = val.motivation
    form.softSkills = val.softSkills
    form.petProjects = val.petProjects
    form.jobExp = val.jobExp
    form.hardSkills = val.hardSkills
    form.workFormat = val.workFormat
  },
  { immediate: true },
)

function onSubmit() {
  emit('submit', { ...form })
}
</script>

<template>
  <form class="stack" @submit.prevent="onSubmit">
    <div class="metrics-grid">
      <label v-for="field in METRIC_FIELDS" :key="field.key" class="metric-field">
        <span class="metric-field__top">
          <span>{{ field.label }}</span>
          <strong class="metric-field__value">{{ form[field.key] }} / 100</strong>
        </span>
        <input v-model.number="form[field.key]" type="range" min="0" max="100" step="1" class="metric-range" />
      </label>
    </div>

    <div class="row">
      <BaseButton variant="primary" type="submit" :loading="loading">{{ submitLabel }}</BaseButton>
      <slot name="actions" />
    </div>
  </form>
</template>

<style scoped>
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.metric-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--font-size-s);
}

.metric-field__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-s);
}

.metric-field__value {
  color: var(--color-primary);
}

.metric-range {
  width: 100%;
  accent-color: var(--color-primary);
}

@media (max-width: 640px) {
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}
</style>
