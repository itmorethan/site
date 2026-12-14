<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/shared/api/http'
import { connect as connectInterview } from '@/features/interviews/api'
import type { LiveSession } from '@/features/interviews/types'
import VideoTile from '@/features/interviews/components/VideoTile.vue'
import RoomInterviewerControls from '@/features/interviews/components/RoomInterviewerControls.vue'
import RoomToolbar from '@/features/interviews/components/RoomToolbar.vue'
import { BaseButton, BaseCard, type SelectOption } from '@/shared/ui'
import { useLanguages } from '@/features/catalogs/queries'
import { formatCountdown, useNow } from '@/shared/composables/useCountdown'
import { useInterview, useInvalidateInterview } from '@/features/interviews/queries'
import { useNotifications } from '@/shared/composables/useNotifications'
import { useSession } from '@/features/auth/useSession'
import { useTheme } from '@/shared/composables/useTheme'
import { closedLabel, roleLabel } from '@/features/interviews/livecoding/labels'
import type { ServerMessage } from '@/features/interviews/livecoding/protocol'
import { useLiveEditor } from '@/features/interviews/livecoding/useLiveEditor'
import { requestDevices, useMediaRoom } from '@/features/interviews/livecoding/useMediaRoom'
import { getErrorMessage } from '@/shared/utils/errors'
import { formatDateTime } from '@/shared/utils/format'

const { interviewId } = defineProps<{ interviewId: string }>()

type Stage = 'lobby' | 'connecting' | 'too-early' | 'room' | 'error'

const router = useRouter()
const { person } = useSession()
const { isDark } = useTheme()
const { show } = useNotifications()
const { tiles, connected: mediaConnected, connect: connectMedia, disconnect: disconnectMedia, setCamera, setMicrophone } = useMediaRoom()
const invalidateInterview = useInvalidateInterview()

const stage = ref<Stage>('lobby')
const stageError = ref<string | null>(null)
const opensAt = ref<string | null>(null)
const session = shallowRef<LiveSession | null>(null)
const editorHost = useTemplateRef<HTMLElement>('editorHost')
const { nowMs: now } = useNow()
const camera = ref(true)
const microphone = ref(true)

const isInterviewer = computed(() => session.value?.role === 'INTERVIEWER')

const interviewQuery = useInterview(() => interviewId)
const languagesQuery = useLanguages()

const interview = computed(() => interviewQuery.data.value ?? null)
const languages = computed(() => languagesQuery.data.value ?? [])

const languageOptions = computed<SelectOption[]>(() =>
  languages.value.map((language) => ({
    value: language.id,
    label: `${language.name} ${language.version}`,
  })),
)

const editor = useLiveEditor({ dark: isDark, languages, onMessage })
const editorState = editor.state

watch(
  interviewQuery.error,
  (err) => {
    if (err && !interview.value && stage.value === 'lobby') {
      stage.value = 'error'
      stageError.value = getErrorMessage(err, 'Не удалось загрузить интервью')
    }
  },
  { immediate: true },
)

const closed = computed(() => !!editorState.closedReason || editorState.closeCode != null)

const remaining = computed(() => {
  if (closed.value) return null
  const endsAt = editorState.endsAt ?? session.value?.endsAt
  if (!endsAt) return null
  const seconds = Math.max(0, Math.floor((new Date(endsAt).getTime() - now.value) / 1000))
  return formatCountdown(seconds)
})

const currentLanguageId = computed({
  get: () => editorState.languageId ?? '',
  set: (languageId: string) => {
    if (languageId) editor.changeLanguage(languageId)
  },
})

function nameOf(personId: string): string {
  return editorState.participants.find((p) => p.personId === personId)?.name ?? 'Участник'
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
      invalidateInterview(interviewId)
      break
    case 'recording.status':
      if (message.status === 'FAILED') show('danger', 'Запись интервью прервалась с ошибкой.')
      else if (message.status === 'RECORDING') show('success', 'Идёт запись интервью.')
      break
    case 'editor.closed':
      show(message.reason === 'REMOVED' ? 'danger' : 'info', closedLabel[message.reason])
      disconnectMedia()
      invalidateInterview(interviewId)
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
    liveSession = await connectInterview(interviewId)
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

  if (editorHost.value) {
    editor.attach(editorHost.value, liveSession.editorWebsocketUrl)
  }

  try {
    await connectMedia(liveSession.mediaServerUrl, liveSession.mediaToken, true, () => {
      if (!editorState.closedReason) show('warning', 'Соединение с видеосервером потеряно.')
    })
  } catch (e) {
    show('danger', `Видео недоступно: ${e instanceof Error ? e.message : e}`)
  }
}

async function leave(): Promise<void> {
  editor.dispose()
  disconnectMedia()
  await router.push({ name: 'interviews' })
}

async function toggleCamera() {
  camera.value = !camera.value
  await setCamera(camera.value)
}

async function toggleMicrophone() {
  microphone.value = !microphone.value
  await setMicrophone(microphone.value)
}
</script>

<template>
  <div class="page page-wide">
    <div class="page-header room-header">
      <div>
        <h1>{{ interview?.vacancy.title ?? 'Интервью' }}</h1>
        <p v-if="interview" class="muted room-meta">
          {{ interview.candidate.name }} · {{ formatDateTime(interview.scheduledStart) }} — {{ formatDateTime(interview.scheduledEnd) }}
        </p>
      </div>
    </div>

    <BaseCard v-if="stage === 'lobby' || stage === 'connecting'" class="lobby">
      <h2>Подключение к интервью</h2>
      <p class="secondary">Браузер запросит доступ к камере и микрофону — они нужны для видеосвязи и записи интервью.</p>
      <p v-if="stageError" class="field-error">{{ stageError }}</p>
      <div class="row lobby__actions">
        <BaseButton variant="primary" :loading="stage === 'connecting'" :disabled="!interview" @click="join">
          {{ stage === 'connecting' ? 'Подключение…' : 'Войти в комнату' }}
        </BaseButton>
        <BaseButton variant="secondary" :to="{ name: 'interviews' }">Назад</BaseButton>
      </div>
    </BaseCard>

    <BaseCard v-else-if="stage === 'too-early'" class="lobby">
      <h2>Комната ещё закрыта</h2>
      <p class="secondary">
        Подключиться можно с <strong>{{ formatDateTime(opensAt!) }}</strong>. Интервью начнётся
        <strong>{{ interview ? formatDateTime(interview.scheduledStart) : '' }}</strong>.
      </p>
      <div class="row lobby__actions">
        <BaseButton variant="primary" @click="join">Проверить снова</BaseButton>
        <BaseButton variant="secondary" :to="{ name: 'interviews' }">Назад</BaseButton>
      </div>
    </BaseCard>

    <BaseCard v-else-if="stage === 'error'" class="lobby">
      <h2>Не удалось открыть интервью</h2>
      <p class="field-error">{{ stageError }}</p>
      <div class="lobby__actions">
        <BaseButton variant="secondary" :to="{ name: 'interviews' }">К списку интервью</BaseButton>
      </div>
    </BaseCard>

    <div v-show="stage === 'room'" class="room">
      <section class="editor-column">
        <RoomToolbar
          v-model:language-id="currentLanguageId"
          :closed="closed"
          :connected="editorState.connected"
          :read-only="editorState.readOnly"
          :recording-status="editorState.recordingStatus"
          :remaining="remaining"
          :language-options="languageOptions"
          :can-change-language="isInterviewer"
        />

        <BaseCard padding="none" class="editor-card">
          <div ref="editorHost" class="editor" />
        </BaseCard>
        <p v-if="editorState.closeCode === 4001" class="field-error">Вы открыли интервью в другой вкладке.</p>
      </section>

      <aside class="side">
        <div class="videos">
          <VideoTile v-for="tile in tiles" :key="tile.identity" :tile="tile" />
        </div>

        <BaseCard padding="sm">
          <div class="row">
            <BaseButton size="sm" variant="secondary" :disabled="!mediaConnected" @click="toggleMicrophone">
              {{ microphone ? 'Выкл. микрофон' : 'Вкл. микрофон' }}
            </BaseButton>
            <BaseButton size="sm" variant="secondary" :disabled="!mediaConnected" @click="toggleCamera">
              {{ camera ? 'Выкл. камеру' : 'Вкл. камеру' }}
            </BaseButton>
            <BaseButton size="sm" variant="danger" @click="leave">Выйти</BaseButton>
          </div>
        </BaseCard>

        <BaseCard padding="sm">
          <h3>Участники</h3>
          <ul class="participants">
            <li v-for="participant in editorState.participants" :key="participant.personId" class="participant-row">
              <span class="dot" :class="{ online: participant.online }" />
              <span>{{ participant.name }}</span>
              <span class="muted">{{ roleLabel[participant.role] }}</span>
              <span v-if="participant.personId === person?.id" class="muted">(вы)</span>
            </li>
          </ul>
        </BaseCard>

        <RoomInterviewerControls
          v-if="isInterviewer && !closed"
          :interview-id="interviewId"
          :session="session"
          :enabled="stage === 'room' && isInterviewer"
        />
      </aside>
    </div>
  </div>
</template>

<style scoped>
.room-header {
  margin-bottom: var(--space-m);
}

.room-meta {
  margin: var(--space-xs) 0 0;
}

.lobby {
  max-width: 560px;
}

.lobby__actions {
  margin-top: var(--space-m);
}

.room {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: var(--space-m);
  align-items: start;
}

.editor-column {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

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

.editor-card {
  overflow: hidden;
}

.editor {
  height: 70vh;
}

/* noinspection CssUnusedSymbol */
.editor :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}

/* noinspection CssUnusedSymbol */
.editor :deep(.cm-scroller) {
  font-family: var(--font-mono), monospace;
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
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.participant-row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
}

.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-text-muted);
  flex-shrink: 0;
}

.dot.online {
  background: var(--color-success);
}

.extend-input {
  width: 88px;
}

.invite-input {
  flex: 1;
  min-width: 160px;
}

.controls-subtitle {
  margin-top: var(--space-s);
}

@media (max-width: 1000px) {
  .room {
    grid-template-columns: 1fr;
  }
}
</style>
