<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSubmissionSource } from '@/features/contests/submissionsQueries'
import type { Submission } from '@/features/contests/types'
import { BaseButton, BaseCard, BaseModal, BaseSelect, StatusBadge, type SelectOption } from '@/shared/ui'
import {
  formatDateTime,
  submissionStatusLabel,
  submissionStatusTone,
  submissionVerdictLabel,
  submissionVerdictTone,
} from '@/shared/utils/format'

const selectedAttemptId = defineModel<string>('attemptId', { default: '' })

const { submissions, showCandidate, attemptOptions = [] } = defineProps<{
  submissions: Submission[]
  showCandidate: boolean
  attemptOptions?: SelectOption[]
}>()

const viewedSubmissionId = ref<string | null>(null)
const sourceQuery = useSubmissionSource(viewedSubmissionId)
const sourceLoading = computed(() => sourceQuery.isPending.value)
const viewedSource = computed(() => sourceQuery.data.value ?? '')
const sourceModalOpen = computed({
  get: () => viewedSubmissionId.value !== null,
  set: (value: boolean) => {
    if (!value) viewedSubmissionId.value = null
  },
})
</script>

<template>
  <BaseCard padding="none" class="table-card">
    <div class="table-card__header">
      <h2>Посылки</h2>
      <BaseSelect
        v-if="attemptOptions.length > 1"
        v-model="selectedAttemptId"
        class="attempt-select"
        placeholder="Все попытки"
        :options="attemptOptions"
      />
    </div>
    <div v-if="!submissions.length" class="table-card__empty muted">Посылок по этой задаче пока нет.</div>
    <table v-else>
      <thead>
        <tr>
          <th>#</th>
          <th v-if="showCandidate">Кандидат</th>
          <th>Язык</th>
          <th>Статус / Вердикт</th>
          <th>Ресурсы</th>
          <th>AI-оценка</th>
          <th>Время</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="sub in submissions" :key="sub.id">
          <td>{{ sub.attempt }}</td>
          <td v-if="showCandidate">{{ sub.sender.name }}</td>
          <td>{{ sub.language.name }} {{ sub.language.version }}</td>
          <td>
            <StatusBadge
              v-if="sub.result?.verdict"
              :tone="submissionVerdictTone[sub.result.verdict]"
              :label="submissionVerdictLabel[sub.result.verdict]"
            />
            <StatusBadge
              v-else
              :tone="submissionStatusTone[sub.status]"
              :label="submissionStatusLabel[sub.status]"
            />
          </td>
          <td class="muted">
            <template v-if="sub.result?.executionTime != null || sub.result?.memoryUsed != null">
              {{ sub.result?.executionTime ?? '—' }} мс · {{ sub.result?.memoryUsed ?? '—' }} КБ
            </template>
            <template v-else>—</template>
          </td>
          <td>
            <strong>{{ sub.aiScore !== null ? `${sub.aiScore}/100` : '—' }}</strong>
          </td>
          <td class="muted">{{ formatDateTime(sub.submittedAt) }}</td>
          <td>
            <BaseButton size="sm" variant="secondary" @click="viewedSubmissionId = sub.id">Код</BaseButton>
          </td>
        </tr>
      </tbody>
    </table>

    <BaseModal v-model:open="sourceModalOpen" title="Исходный код посылки" size="lg">
      <p v-if="sourceLoading" class="muted">Загрузка…</p>
      <pre v-else class="code-preview mono">{{ viewedSource || '(пусто)' }}</pre>
      <template #footer>
        <BaseButton variant="secondary" @click="sourceModalOpen = false">Закрыть</BaseButton>
      </template>
    </BaseModal>
  </BaseCard>
</template>

<style scoped>
.attempt-select {
  min-width: 180px;
}

.table-card {
  overflow-x: auto;
}

.table-card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  padding: var(--space-l) var(--space-l) var(--space-s);
}

.table-card__header h2 {
  margin: 0;
}

.table-card__empty {
  padding: 0 var(--space-l) var(--space-l);
}

.code-preview {
  white-space: pre-wrap;
  margin: 0;
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-s);
  overflow-x: auto;
}
</style>
