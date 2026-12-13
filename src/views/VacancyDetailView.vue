<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ApiError } from '@/api/http'
import { BaseButton, BaseCard, EmptyState, SkillTag, StatusBadge } from '@/components/ui'
import { useSession } from '@/composables/useSession'
import { useVacancy, useVacancyContests } from '@/composables/useVacancies'
import {
  formatDate,
  formatDateTime,
  formatIsoDuration,
  formatSalary,
  vacancyStatusLabel,
  vacancyStatusTone,
} from '@/utils/format'

const { vacancyId } = defineProps<{ vacancyId: string }>()

const route = useRoute()
const { person } = useSession()

const vacancyQuery = useVacancy(() => vacancyId)
const contestsQuery = useVacancyContests(() => vacancyId)

const vacancy = computed(() => vacancyQuery.data.value ?? null)
const contests = computed(() => contestsQuery.data.value ?? [])
const loading = computed(() => vacancyQuery.isPending.value)
const errorMessage = computed(() => {
  const err = vacancyQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить вакансию'
})
</script>

<template>
  <div class="page">
    <div class="back-link">
      <RouterLink :to="{ name: 'vacancies' }">← Все вакансии</RouterLink>
    </div>

    <EmptyState v-if="errorMessage" tone="danger" title="Не удалось открыть вакансию" :description="errorMessage">
      <template #actions>
        <BaseButton variant="secondary" :to="{ name: 'vacancies' }">К каталогу вакансий</BaseButton>
      </template>
    </EmptyState>
    <EmptyState v-else-if="loading" title="Загрузка вакансии…" />

    <div v-else-if="vacancy" class="stack">
      <BaseCard padding="lg" class="hero">
        <div class="hero__top">
          <h1>{{ vacancy.title }}</h1>
          <StatusBadge :tone="vacancyStatusTone[vacancy.status]" :label="vacancyStatusLabel[vacancy.status]" />
        </div>

        <div class="hero__salary">{{ formatSalary(vacancy.salary) }}</div>

        <div class="hero__meta">
          <span><strong>{{ vacancy.company.name }}</strong></span>
          <span class="muted">· Команда: {{ vacancy.team.name }}</span>
          <span v-if="vacancy.city" class="muted">· {{ vacancy.city }}</span>
          <span class="muted">· Опубликована {{ formatDate(vacancy.createdAt) }}</span>
          <span v-if="vacancy.closedAt" class="muted">· Закрыта {{ formatDate(vacancy.closedAt) }}</span>
        </div>

        <div class="row hero__actions">
          <BaseButton
            v-if="!person && vacancy.status === 'OPEN'"
            variant="primary"
            :to="{ name: 'login', query: { redirect: route.fullPath } }"
          >
            Войти, чтобы откликнуться
          </BaseButton>
          <BaseButton
            v-else-if="person?.role === 'CANDIDATE' && vacancy.status === 'OPEN'"
            variant="primary"
            :to="{ name: 'vacancy-apply', params: { vacancyId: vacancy.id } }"
          >
            Откликнуться
          </BaseButton>
        </div>
      </BaseCard>

      <BaseCard>
        <h2>Описание вакансии</h2>
        <p class="description">{{ vacancy.description }}</p>

        <template v-if="vacancy.skills.length">
          <h3 class="skills-title">Ключевые навыки</h3>
          <div class="skills-wrap">
            <SkillTag v-for="skill in vacancy.skills" :key="skill.id" :label="skill.name" />
          </div>
        </template>
      </BaseCard>

      <BaseCard v-if="contests.length">
        <h2>Тестовые контесты</h2>
        <div class="stack-sm">
          <div v-for="contest in contests" :key="contest.id" class="contest-row">
            <div>
              <strong>{{ contest.name }}</strong>
              <div class="muted">
                {{ formatDateTime(contest.scheduledTime) }} — {{ formatDateTime(contest.endTime) }}
                · длительность {{ formatIsoDuration(contest.duration) }}
              </div>
            </div>
            <BaseButton
              v-if="person && ['CANDIDATE', 'HR', 'TEAM_LEAD', 'ADMIN'].includes(person.role)"
              size="sm"
              variant="secondary"
              :to="{ name: 'contest-solve', params: { contestId: contest.id } }"
            >
              Открыть
            </BaseButton>
          </div>
        </div>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.hero {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.hero__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.hero__top h1 {
  margin: 0;
}

.hero__salary {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-text);
}

.hero__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: var(--font-size-s);
}

.hero__actions {
  margin-top: var(--space-s);
}

.description {
  white-space: pre-line;
  color: var(--color-text);
}

.skills-title {
  margin-top: var(--space-l);
  margin-bottom: var(--space-s);
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-s);
}

.contest-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  padding: var(--space-s) 0;
  border-bottom: 1px solid var(--color-border);
}

.contest-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
</style>
