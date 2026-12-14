<script setup lang="ts">
import type { Contest, ContestAttempt } from '@/features/contests/types'
import { BaseButton, BaseCard, StatusBadge } from '@/shared/ui'
import { formatDateTime } from '@/shared/utils/format'

const {
  contest,
  activeAttempt,
  attemptsCount,
  remainingLabel,
  canStart,
  starting,
  finishing,
} = defineProps<{
  contest: Contest
  activeAttempt: ContestAttempt | null
  attemptsCount: number
  remainingLabel: string
  canStart: boolean
  starting: boolean
  finishing: boolean
}>()

const emit = defineEmits<{
  start: []
  finish: []
}>()
</script>

<template>
  <BaseCard class="attempt-bar">
    <div v-if="activeAttempt" class="attempt-bar__content">
      <div class="attempt-bar__info">
        <StatusBadge tone="success" :label="`Попытка #${activeAttempt.attemptNumber} активна`" />
        <span class="attempt-bar__timer mono">Осталось: {{ remainingLabel }}</span>
        <span class="muted">до {{ formatDateTime(activeAttempt.expiresAt) }}</span>
      </div>
      <BaseButton size="sm" variant="danger" :loading="finishing" @click="emit('finish')">
        Завершить попытку
      </BaseButton>
    </div>

    <div v-else class="attempt-bar__content">
      <div class="attempt-bar__info">
        <span>
          Использовано попыток: <strong>{{ attemptsCount }}</strong> из <strong>{{ contest.maxAttempts }}</strong>
        </span>
        <StatusBadge
          v-if="attemptsCount >= contest.maxAttempts"
          tone="neutral"
          label="Попытки исчерпаны"
        />
      </div>
      <BaseButton v-if="canStart" variant="primary" :loading="starting" @click="emit('start')">
        Начать попытку
      </BaseButton>
    </div>
  </BaseCard>
</template>

<style scoped>
.attempt-bar {
  margin-bottom: var(--space-l);
}

.attempt-bar__content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.attempt-bar__info {
  display: flex;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.attempt-bar__timer {
  font-weight: 700;
  font-size: var(--font-size-m);
}
</style>
