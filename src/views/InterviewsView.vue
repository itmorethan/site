<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import * as api from '@/api/interviews'
import type { Interview, InterviewCode } from '@/api/types'
import { useSession } from '@/composables/useSession'
import { formatDateTime, recordingLabel, statusLabel } from '@/livecoding/labels'

const { person } = useSession()
const router = useRouter()

const interviews = ref<Interview[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const manualId = ref('')
const code = ref<InterviewCode | null>(null)

const canViewResults = computed(() => ['HR', 'TEAM_LEAD', 'ADMIN'].includes(person.value?.role ?? ''))

onMounted(async () => {
  try {
    interviews.value = (await api.getInterviews()).content
  } catch (e) {
    error.value = e instanceof ApiError && e.status === 403 ? 'Список интервью недоступен для вашей роли' : 'Не удалось загрузить интервью'
  } finally {
    loading.value = false
  }
})

function isOpen(interview: Interview): boolean {
  return interview.status === 'SCHEDULED' && interview.endedAt === null
}

function openRoom(interviewId: string) {
  void router.push({ name: 'room', params: { interviewId } })
}

async function showCode(interviewId: string) {
  try {
    code.value = await api.getCode(interviewId)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Не удалось загрузить код'
  }
}
</script>

<template>
  <div class="page">
    <h1>Интервью</h1>

    <div class="card row manual">
      <span>Открыть комнату по ID:</span>
      <input v-model="manualId" class="input mono" placeholder="00000000-0000-0000-0000-000000000000" size="40" />
      <button class="btn" type="button" :disabled="!manualId.trim()" @click="openRoom(manualId.trim())">Открыть</button>
    </div>

    <p v-if="error" class="field-error">{{ error }}</p>
    <p v-if="loading" class="muted">Загрузка…</p>
    <p v-else-if="!interviews.length && !error" class="muted">Интервью пока нет.</p>

    <div v-if="interviews.length" class="card">
      <table>
        <thead>
          <tr>
            <th>Вакансия</th>
            <th>Кандидат</th>
            <th>Время</th>
            <th>Статус</th>
            <th>Запись</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="interview in interviews" :key="interview.id">
            <td>{{ interview.vacancy.title }}</td>
            <td>{{ interview.candidate.name }}</td>
            <td>
              {{ formatDateTime(interview.scheduledStart) }} — {{ formatDateTime(interview.scheduledEnd) }}
              <div v-if="interview.extendedMinutes" class="muted">продлено на {{ interview.extendedMinutes }} мин.</div>
            </td>
            <td>{{ statusLabel(interview) }}</td>
            <td>{{ recordingLabel[interview.recordingStatus] }}</td>
            <td class="row">
              <button v-if="isOpen(interview)" class="btn btn-primary" type="button" @click="openRoom(interview.id)">
                В комнату
              </button>
              <template v-if="canViewResults && interview.endedAt">
                <button class="btn" type="button" @click="showCode(interview.id)">Код</button>
                <a
                  v-if="interview.recordingStatus === 'AVAILABLE'"
                  class="btn"
                  :href="api.recordingUrl(interview.id)"
                  target="_blank"
                  rel="noopener"
                  >Запись</a
                >
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="code" class="card code">
      <div class="row">
        <h2>Код интервью</h2>
        <button class="btn" type="button" @click="code = null">Закрыть</button>
      </div>
      <pre class="mono">{{ code.code || '(пусто)' }}</pre>
    </div>
  </div>
</template>

<style scoped>
.manual {
  margin-bottom: var(--space-m);
}

.code {
  margin-top: var(--space-m);
}

pre {
  white-space: pre-wrap;
  margin: 0;
}
</style>
