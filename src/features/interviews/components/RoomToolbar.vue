<script setup lang="ts">
import { recordingLabel, recordingTone } from '@/features/interviews/livecoding/labels'
import type { RecordingStatus } from '@/shared/api/types'
import { BaseCard, BaseSelect, StatusBadge, type SelectOption } from '@/shared/ui'

const languageId = defineModel<string>('languageId', { required: true })

const {
  closed,
  connected,
  readOnly,
  recordingStatus,
  remaining,
  languageOptions,
  canChangeLanguage,
} = defineProps<{
  closed: boolean
  connected: boolean
  readOnly: boolean
  recordingStatus: RecordingStatus
  remaining: string | null
  languageOptions: SelectOption[]
  canChangeLanguage: boolean
}>()
</script>

<template>
  <BaseCard padding="sm" class="toolbar">
    <div class="row">
      <StatusBadge v-if="closed" tone="neutral" label="интервью закрыто" />
      <template v-else>
        <StatusBadge
          :tone="connected ? 'success' : 'danger'"
          :label="connected ? 'онлайн' : 'нет связи'"
          dot
        />
        <StatusBadge v-if="readOnly" tone="neutral" label="только чтение" />
        <StatusBadge
          :tone="recordingTone[recordingStatus]"
          :label="`запись: ${recordingLabel[recordingStatus]}`"
        />
      </template>
      <span v-if="remaining" class="timer mono">⏱ {{ remaining }}</span>
      <span class="spacer" />
      <div class="language-picker">
        <span class="muted">Язык</span>
        <BaseSelect
          v-model="languageId"
          class="language-picker__select"
          placeholder="не выбран"
          :options="languageOptions"
          :disabled="!canChangeLanguage || closed"
        />
      </div>
    </div>
  </BaseCard>
</template>

<style scoped>
.timer {
  font-size: var(--font-size-s);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.language-picker {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.language-picker__select {
  min-width: 180px;
}
</style>
