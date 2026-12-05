<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { connect as connectInterview } from '@/api/interviews'
import type { LiveSession } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import VideoTile from '@/components/VideoTile.vue'
import { useBanners } from '@/composables/useBanners'
import {
  useExtendInterview,
  useInterview,
  useInvalidateInterview,
  useInviteParticipant,
  useLanguages,
  useParticipants,
  useRemoveParticipant,
  useUpdateInterviewStatus,
} from '@/composables/useInterviews'
import { useSession } from '@/composables/useSession'
import { useTheme } from '@/composables/useTheme'
import { closedLabel, formatDateTime, recordingLabel, roleLabel } from '@/livecoding/labels'
import type { ServerMessage } from '@/livecoding/protocol'
import { useLiveEditor } from '@/livecoding/useLiveEditor'
import { requestDevices, useMediaRoom } from '@/livecoding/useMediaRoom'

const props = defineProps<{ interviewId: string }>()

type Stage = 'lobby' | 'connecting' | 'too-early' | 'room' | 'error'

const router = useRouter()
const { person } = useSession()
const { isDark } = useTheme()
const { banners, show, dismiss } = useBanners()
const media = useMediaRoom()
const invalidateInterview = useInvalidateInterview()

const stage = ref<Stage>('lobby')
const stageError = ref<string | null>(null)
const opensAt = ref<string | null>(null)
const session = shallowRef<LiveSession | null>(null)
const editorHost = ref<HTMLElement | null>(null)
const now = ref(Date.now())
const camera = ref(true)
const microphone = ref(true)

const extendMinutes = ref(10)
const inviteId = ref('')

const editor = shallowRef<ReturnType<typeof useLiveEditor> | null>(null)
const editorState = computed(() => editor.value?.state ?? null)
const isInterviewer = computed(() => session.value?.role === 'INTERVIEWER')

const interviewQuery = useInterview(() => props.interviewId)
const languagesQuery = useLanguages()
const participantsQuery = useParticipants(
  () => props.interviewId,
  () => stage.value === 'room' && isInterviewer.value,
)

const interview = computed(() => interviewQuery.data.value ?? null)
const languages = computed(() => languagesQuery.data.value ?? [])
const roster = computed(() => participantsQuery.data.value ?? [])

const extendMutation = useExtendInterview(() => props.interviewId)
const updateStatusMutation = useUpdateInterviewStatus(() => props.interviewId)
const inviteMutation = useInviteParticipant(() => props.interviewId)
const removeMutation = useRemoveParticipant(() => props.interviewId)

watch(
  interviewQuery.error,
  (err) => {
    if (err && !interview.value && stage.value === 'lobby') {
      stage.value = 'error'
      stageError.value = err instanceof ApiError ? err.message : 'Не удалось загрузить интервью'
    }
  },
  { immediate: true },
)

watch(participantsQuery.error, (err) => {
  if (err) {
    show('danger', err instanceof ApiError ? err.message : String(err))
  }
})

const clock = setInterval(() => (now.value = Date.now()), 1000)
onBeforeUnmount(() => {
  clearInterval(clock)
  editor.value?.dispose()
})

const closed = computed(() => !!editorState.value?.closedReason || editorState.value?.closeCode != null)

const remaining = computed(() => {
  if (closed.value) return null
  const endsAt = editorState.value?.endsAt ?? session.value?.endsAt
  if (!endsAt) return null
  const seconds = Math.max(0, Math.floor((new Date(endsAt).getTime() - now.value) / 1000))
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
})

const currentLanguageId = computed({
  get: () => editorState.value?.languageId ?? '',
  set: (languageId: string) => {
    if (languageId) editor.value?.changeLanguage(languageId)
  },
})

function nameOf(personId: string): string {
  return editorState.value?.participants.find((p) => p.personId === personId)?.name ?? 'Участник'
}

function onMessage(message: ServerMessage): void {
  switch (message.type) {
    case 'participant.missing':
      show('warning', `${nameOf(message.personId)} не подключился к интервью. Ему отправлено напоминание.`)
      break
    case 'session.ending':
      show('warning', `Интервью завершится в ${formatDateTime(message.endsAt)}.`)
      break
    case 'session.extended':
      show('info', `Интервью продлено на ${message.minutes} мин. Можно продлить ещё на ${message.remainingMinutes} мин.`)
      if (session.value?.extension) {
        session.value = { ...session.value, extension: { ...session.value.extension, remainingMinutes: message.remainingMinutes } }
      }
      invalidateInterview(props.interviewId)
      break
    case 'recording.status':
      if (message.status === 'FAILED') show('danger', 'Запись интервью прервалась с ошибкой.')
      else if (message.status === 'RECORDING') show('success', 'Идёт запись интервью.')
      break
    case 'editor.closed':
      show(message.reason === 'REMOVED' ? 'danger' : 'info', closedLabel[message.reason])
      media.disconnect()
      invalidateInterview(props.interviewId)
      break
    case 'error':
      show('danger', `${message.code}: ${message.message}`)
      break
  }
}

async function join(): Promise<void> {
  stage.value = 'connecting'
  stageError.value = null
  let liveSession: LiveSession
  try {
    liveSession = await connectInterview(props.interviewId)
  } catch (e) {
    const match = e instanceof ApiError && e.status === 409 ? /opens at (\S+)/.exec(e.message) : null
    if (match) {
      opensAt.value = match[1]
      stage.value = 'too-early'
    } else {
      stage.value = 'error'
      stageError.value = e instanceof ApiError ? e.message : 'Не удалось подключиться к интервью'
    }
    return
  }

  try {
    await requestDevices()
  } catch {
    stage.value = 'lobby'
    stageError.value = 'Разрешите доступ к камере и микрофону в настройках браузера и повторите попытку.'
    return
  }

  session.value = liveSession
  stage.value = 'room'
  await nextTick()

  editor.value = useLiveEditor({ url: liveSession.editorWebsocketUrl, dark: isDark, languages, onMessage })
  editor.value.attach(editorHost.value!)

  try {
    await media.connect(liveSession.mediaServerUrl, liveSession.mediaToken, true, () => {
      if (!editorState.value?.closedReason) show('warning', 'Соединение с видеосервером потеряно.')
    })
  } catch (e) {
    show('danger', `Видео недоступно: ${e instanceof Error ? e.message : e}`)
  }
}

async function leave(): Promise<void> {
  editor.value?.dispose()
  editor.value = null
  media.disconnect()
  await router.push({ name: 'interviews' })
}

async function toggleCamera() {
  camera.value = !camera.value
  await media.setCamera(camera.value)
}

async function toggleMicrophone() {
  microphone.value = !microphone.value
  await media.setMicrophone(microphone.value)
}

async function run(action: () => Promise<unknown>, success?: string) {
  try {
    await action()
    if (success) show('success', success)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : String(e))
  }
}

const extend = () => run(() => extendMutation.mutateAsync(extendMinutes.value))

const finish = (status: 'COMPLETED' | 'CANCELLED') => run(() => updateStatusMutation.mutateAsync(status))

const invite = () =>
  run(async () => {
    await inviteMutation.mutateAsync(inviteId.value.trim())
    inviteId.value = ''
  }, 'Участник приглашён')

const remove = (personId: string) => run(() => removeMutation.mutateAsync(personId))
</script>

<template>
  <div class="page wide">
    <div class="row title">
      <h1>{{ interview?.vacancy.title ?? 'Интервью' }}</h1>
      <span v-if="interview" class="muted">
        {{ interview.candidate.name }} · {{ formatDateTime(interview.scheduledStart) }} — {{ formatDateTime(interview.scheduledEnd) }}
      </span>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <div v-if="stage === 'lobby' || stage === 'connecting'" class="card lobby">
      <h2>Подключение к интервью</h2>
      <p>Браузер запросит доступ к камере и микрофону — они нужны для видеосвязи и записи интервью.</p>
      <p v-if="stageError" class="field-error">{{ stageError }}</p>
      <div class="row">
        <button class="btn btn-primary" type="button" :disabled="stage === 'connecting' || !interview" @click="join">
          {{ stage === 'connecting' ? 'Подключение…' : 'Войти в комнату' }}
        </button>
        <RouterLink class="btn" :to="{ name: 'interviews' }">Назад</RouterLink>
      </div>
    </div>

    <div v-else-if="stage === 'too-early'" class="card lobby">
      <h2>Комната ещё закрыта</h2>
      <p>
        Подключиться можно с <strong>{{ formatDateTime(opensAt!) }}</strong>. Интервью начнётся
        <strong>{{ interview ? formatDateTime(interview.scheduledStart) : '' }}</strong>.
      </p>
      <div class="row">
        <button class="btn btn-primary" type="button" @click="join">Проверить снова</button>
        <RouterLink class="btn" :to="{ name: 'interviews' }">Назад</RouterLink>
      </div>
    </div>

    <div v-else-if="stage === 'error'" class="card lobby">
      <h2>Не удалось открыть интервью</h2>
      <p class="field-error">{{ stageError }}</p>
      <RouterLink class="btn" :to="{ name: 'interviews' }">К списку интервью</RouterLink>
    </div>

    <div v-show="stage === 'room'" class="room">
      <section class="editor-column">
        <div class="card toolbar row">
          <span v-if="closed" class="badge badge-muted">интервью закрыто</span>
          <template v-else>
            <span class="badge" :class="editorState?.connected ? 'badge-success' : 'badge-danger'">
              {{ editorState?.connected ? 'онлайн' : 'нет связи' }}
            </span>
            <span v-if="editorState?.readOnly" class="badge badge-muted">только чтение</span>
            <span class="badge badge-accent">запись: {{ recordingLabel[editorState?.recordingStatus ?? 'NONE'] }}</span>
          </template>
          <span v-if="remaining" class="mono">⏱ {{ remaining }}</span>
          <span class="spacer" />
          <label class="row">
            <span class="muted">Язык</span>
            <select v-model="currentLanguageId" class="input" :disabled="!isInterviewer || closed">
              <option value="" disabled>не выбран</option>
              <option v-for="language in languages" :key="language.id" :value="language.id">
                {{ language.name }} {{ language.version }}
              </option>
            </select>
          </label>
        </div>
        <div ref="editorHost" class="editor card" />
        <p v-if="editorState?.closeCode === 4001" class="field-error">Вы открыли интервью в другой вкладке.</p>
      </section>

      <aside class="side">
        <div class="videos">
          <VideoTile v-for="tile in media.tiles.value" :key="tile.identity" :tile="tile" />
        </div>
        <div class="row">
          <button class="btn" type="button" :disabled="!media.connected.value" @click="toggleMicrophone">
            {{ microphone ? 'Выключить микрофон' : 'Включить микрофон' }}
          </button>
          <button class="btn" type="button" :disabled="!media.connected.value" @click="toggleCamera">
            {{ camera ? 'Выключить камеру' : 'Включить камеру' }}
          </button>
          <button class="btn btn-danger" type="button" @click="leave">Выйти</button>
        </div>

        <div class="card">
          <h2>Участники</h2>
          <ul class="participants">
            <li v-for="participant in editorState?.participants ?? []" :key="participant.personId">
              <span class="dot" :class="{ online: participant.online }" />
              {{ participant.name }}
              <span class="muted">{{ roleLabel[participant.role] }}</span>
              <span v-if="participant.personId === person?.id" class="muted">(вы)</span>
            </li>
          </ul>
        </div>

        <div v-if="isInterviewer && !closed" class="card controls">
          <h2>Управление</h2>
          <div class="row">
            <input v-model.number="extendMinutes" class="input" type="number" min="1" style="width: 80px" />
            <span>мин.</span>
            <button class="btn" type="button" :disabled="!session?.extension?.remainingMinutes" @click="extend">Продлить</button>
          </div>
          <p v-if="session?.extension" class="muted">
            Минимум {{ session.extension.minMinutes }} мин., осталось {{ session.extension.remainingMinutes }} мин.
          </p>
          <div class="row">
            <button class="btn btn-primary" type="button" @click="finish('COMPLETED')">Завершить</button>
            <button class="btn btn-danger" type="button" @click="finish('CANCELLED')">Отменить</button>
          </div>

          <h2>Приглашённые</h2>
          <ul class="participants">
            <li v-for="participant in roster" :key="participant.person.id">
              {{ participant.person.name }} <span class="muted">{{ roleLabel[participant.role] }}</span>
              <button
                v-if="participant.role === 'MEMBER'"
                class="btn btn-danger small"
                type="button"
                @click="remove(participant.person.id)"
              >
                Удалить
              </button>
            </li>
          </ul>
          <div class="row">
            <input v-model="inviteId" class="input mono" placeholder="ID сотрудника" size="20" />
            <button class="btn" type="button" :disabled="!inviteId.trim()" @click="invite">Пригласить</button>
          </div>
          <p class="muted">Демо: dev@demo.local — 00000000-0000-0000-0000-00000000a003</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.wide {
  max-width: 1500px;
}

.title h1 {
  margin: 0;
}

.title {
  margin-bottom: var(--space-m);
}

.lobby {
  max-width: 560px;
}

.room {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: var(--space-m);
}

.editor-column {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.toolbar {
  padding: var(--space-s);
}

.spacer {
  flex: 1;
}

.editor {
  padding: 0;
  overflow: hidden;
  height: 70vh;
}

.editor :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}

.editor :deep(.cm-scroller) {
  font-family: var(--font-mono);
}

.side {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.videos {
  display: grid;
  gap: var(--space-s);
}

.participants {
  list-style: none;
  padding: 0;
  margin: 0 0 var(--space-s);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-text-muted);
}

.dot.online {
  background: var(--color-success);
}

.controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.controls h2 {
  margin: var(--space-s) 0 0;
}

.small {
  padding: 0 var(--space-s);
  font-size: var(--font-size-s);
}

@media (max-width: 1000px) {
  .room {
    grid-template-columns: 1fr;
  }
}
</style>
