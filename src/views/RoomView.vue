<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { connect as connectInterview } from '@/api/interviews'
import type { LiveSession } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import VideoTile from '@/components/VideoTile.vue'
import { BaseButton, BaseCard, BaseInput, BaseSelect, StatusBadge, type SelectOption } from '@/components/ui'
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
import { closedLabel, formatDateTime, recordingLabel, recordingTone, roleLabel } from '@/livecoding/labels'
import type { ServerMessage } from '@/livecoding/protocol'
import { useLiveEditor } from '@/livecoding/useLiveEditor'
import { requestDevices, useMediaRoom } from '@/livecoding/useMediaRoom'

const { interviewId } = defineProps<{ interviewId: string }>()

type Stage = 'lobby' | 'connecting' | 'too-early' | 'room' | 'error'

const router = useRouter()
const { person } = useSession()
const { isDark } = useTheme()
const { banners, show, dismiss } = useBanners()
const { tiles, connected: mediaConnected, connect: connectMedia, disconnect: disconnectMedia, setCamera, setMicrophone } = useMediaRoom()
const invalidateInterview = useInvalidateInterview()

const stage = ref<Stage>('lobby')
const stageError = ref<string | null>(null)
const opensAt = ref<string | null>(null)
const session = shallowRef<LiveSession | null>(null)
const editorHost = useTemplateRef<HTMLElement>('editorHost')
const now = ref(Date.now())
const camera = ref(true)
const microphone = ref(true)

const extendMinutes = ref<number | string>(10)
const inviteId = ref('')

const isInterviewer = computed(() => session.value?.role === 'INTERVIEWER')

const interviewQuery = useInterview(() => interviewId)
const languagesQuery = useLanguages()
const participantsQuery = useParticipants(
  () => interviewId,
  () => stage.value === 'room' && isInterviewer.value,
)

const interview = computed(() => interviewQuery.data.value ?? null)
const languages = computed(() => languagesQuery.data.value ?? [])
const roster = computed(() => participantsQuery.data.value ?? [])

const languageOptions = computed<SelectOption[]>(() =>
  languages.value.map((language) => ({
    value: language.id,
    label: `${language.name} ${language.version}`,
  })),
)

const editor = useLiveEditor({ dark: isDark, languages, onMessage })
const editorState = editor.state

const extendMutation = useExtendInterview(() => interviewId)
const updateStatusMutation = useUpdateInterviewStatus(() => interviewId)
const inviteMutation = useInviteParticipant(() => interviewId)
const removeMutation = useRemoveParticipant(() => interviewId)

const extending = computed(() => extendMutation.isPending.value)
const updatingStatus = computed(() => updateStatusMutation.isPending.value)
const inviting = computed(() => inviteMutation.isPending.value)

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
onBeforeUnmount(() => clearInterval(clock))

const closed = computed(() => !!editorState.closedReason || editorState.closeCode != null)

const remaining = computed(() => {
  if (closed.value) return null
  const endsAt = editorState.endsAt ?? session.value?.endsAt
  if (!endsAt) return null
  const seconds = Math.max(0, Math.floor((new Date(endsAt).getTime() - now.value) / 1000))
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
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

async function run(action: () => Promise<unknown>, success?: string) {
  try {
    await action()
    if (success) show('success', success)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : String(e))
  }
}

const extend = () => run(() => extendMutation.mutateAsync(Number(extendMinutes.value)))

const finish = (status: 'COMPLETED' | 'CANCELLED') => run(() => updateStatusMutation.mutateAsync(status))

const invite = () =>
  run(async () => {
    await inviteMutation.mutateAsync(inviteId.value.trim())
    inviteId.value = ''
  }, 'Участник приглашён')

const remove = (personId: string) => run(() => removeMutation.mutateAsync(personId))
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

    <BannerList :banners="banners" @dismiss="dismiss" />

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
        <BaseCard padding="sm" class="toolbar">
          <div class="row">
            <StatusBadge v-if="closed" tone="neutral" label="интервью закрыто" />
            <template v-else>
              <StatusBadge
                :tone="editorState.connected ? 'success' : 'danger'"
                :label="editorState.connected ? 'онлайн' : 'нет связи'"
                dot
              />
              <StatusBadge v-if="editorState.readOnly" tone="neutral" label="только чтение" />
              <StatusBadge
                :tone="recordingTone[editorState.recordingStatus]"
                :label="`запись: ${recordingLabel[editorState.recordingStatus]}`"
              />
            </template>
            <span v-if="remaining" class="timer mono">⏱ {{ remaining }}</span>
            <span class="spacer" />
            <div class="language-picker">
              <span class="muted">Язык</span>
              <BaseSelect
                v-model="currentLanguageId"
                class="language-picker__select"
                placeholder="не выбран"
                :options="languageOptions"
                :disabled="!isInterviewer || closed"
              />
            </div>
          </div>
        </BaseCard>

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

        <BaseCard v-if="isInterviewer && !closed" padding="sm" class="stack-sm">
          <h3>Управление</h3>
          <div class="row">
            <BaseInput v-model="extendMinutes" class="extend-input" type="number" min="1" />
            <span class="muted">мин.</span>
            <BaseButton
              size="sm"
              variant="secondary"
              :loading="extending"
              :disabled="!session?.extension?.remainingMinutes"
              @click="extend"
            >
              Продлить
            </BaseButton>
          </div>
          <p v-if="session?.extension" class="muted">
            Минимум {{ session.extension.minMinutes }} мин., осталось {{ session.extension.remainingMinutes }} мин.
          </p>
          <div class="row">
            <BaseButton size="sm" variant="primary" :loading="updatingStatus" @click="finish('COMPLETED')">
              Завершить
            </BaseButton>
            <BaseButton size="sm" variant="danger" :loading="updatingStatus" @click="finish('CANCELLED')">
              Отменить
            </BaseButton>
          </div>

          <h3 class="controls-subtitle">Приглашённые</h3>
          <ul class="participants">
            <li v-for="participant in roster" :key="participant.person.id" class="participant-row">
              <span>{{ participant.person.name }}</span>
              <span class="muted">{{ roleLabel[participant.role] }}</span>
              <span class="spacer" />
              <BaseButton
                v-if="participant.role === 'MEMBER'"
                size="sm"
                variant="danger"
                @click="remove(participant.person.id)"
              >
                Удалить
              </BaseButton>
            </li>
          </ul>
          <form class="row" @submit.prevent="inviteId.trim() && invite()">
            <BaseInput v-model="inviteId" class="invite-input" placeholder="ID сотрудника" mono />
            <BaseButton size="sm" variant="secondary" type="submit" :loading="inviting" :disabled="!inviteId.trim()">
              Пригласить
            </BaseButton>
          </form>
          <p class="muted">Демо: dev@demo.local — 00000000-0000-0000-0000-00000000a003</p>
        </BaseCard>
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
