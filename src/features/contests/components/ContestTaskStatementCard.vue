<script setup lang="ts">
import type { Task, TestCase } from '@/features/tasks/types'
import { BaseCard, StatusBadge } from '@/shared/ui'

const { task, openTests } = defineProps<{
  task: Task
  openTests: TestCase[]
}>()
</script>

<template>
  <BaseCard>
    <div class="task-header">
      <h2>{{ task.name }}</h2>
      <div class="row">
        <StatusBadge tone="neutral" :label="`Время: ${task.timeLimit} мс`" />
        <StatusBadge tone="neutral" :label="`Память: ${task.memoryLimit} МБ`" />
      </div>
    </div>
    <p class="task-description">{{ task.description || 'Описание отсутствует.' }}</p>

    <template v-if="openTests.length">
      <h3 class="tests-title">Примеры тестов</h3>
      <div class="tests-grid">
        <div v-for="(test, idx) in openTests" :key="test.id" class="test-box">
          <div class="muted">Тест #{{ idx + 1 }}</div>
          <div class="test-pair">
            <div>
              <div class="test-label">Ввод</div>
              <pre class="test-pre mono">{{ test.input }}</pre>
            </div>
            <div>
              <div class="test-label">Вывод</div>
              <pre class="test-pre mono">{{ test.output }}</pre>
            </div>
          </div>
        </div>
      </div>
    </template>
  </BaseCard>
</template>

<style scoped>
.task-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
  margin-bottom: var(--space-s);
}

.task-header h2 {
  margin: 0;
}

.task-description {
  white-space: pre-line;
}

.tests-title {
  margin-top: var(--space-l);
  margin-bottom: var(--space-s);
}

.tests-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.test-box {
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
}

.test-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
  margin-top: var(--space-s);
}

.test-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  margin-bottom: var(--space-xs);
}

.test-pre {
  margin: 0;
  padding: var(--space-s);
  border-radius: var(--radius-s);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-s);
  white-space: pre-wrap;
  overflow-x: auto;
}

@media (max-width: 720px) {
  .test-pair {
    grid-template-columns: 1fr;
  }
}
</style>
