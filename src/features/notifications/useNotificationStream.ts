import { onBeforeUnmount, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import { useSession } from '@/features/auth/useSession'
import { NOTIFICATIONS_STREAM_URL, markNotificationAsRead } from '@/features/notifications/api'
import type { Notification, UnreadCount } from '@/features/notifications/types'
import { notificationKeys } from '@/app/queryKeys'
import { refreshTokens } from '@/shared/api/http'
import { useNotifications } from '@/shared/composables/useNotifications'

const INITIAL_RETRY_MS = 2_000
const MAX_RETRY_MS = 30_000
const TOAST_DURATION_MS = 6_000

function isNotificationPayload(value: unknown): value is Notification {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.type === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.message === 'string' &&
    typeof candidate.link === 'string' &&
    typeof candidate.isRead === 'boolean' &&
    typeof candidate.createdAt === 'string'
  )
}

/**
 * Keeps a single Server-Sent Events connection to `/api/notifications/stream` while the user is signed in.
 * Updates TanStack Query caches and displays a transient banner for each incoming notification.
 */
export function useNotificationStream() {
  const { person } = useSession()
  const queryClient = useQueryClient()
  const router = useRouter()
  const { show } = useNotifications()

  let source: EventSource | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let retryDelay = INITIAL_RETRY_MS
  let hadConnection = false
  let disposed = false

  function clearReconnectTimer() {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
  }

  function disconnect() {
    clearReconnectTimer()
    if (source) {
      source.close()
      source = null
    }
  }

  function handleIncoming(notification: Notification) {
    if (!notification.isRead) {
      queryClient.setQueryData<UnreadCount>(notificationKeys.unreadCount, (prev) =>
        prev ? { count: prev.count + 1 } : { count: 1 },
      )
    }
    void queryClient.invalidateQueries({ queryKey: notificationKeys.all })

    const text = notification.message
      ? `${notification.title}: ${notification.message}`
      : notification.title

    show(
      'info',
      text,
      notification.link
        ? {
            label: 'Открыть',
            run: () => {
              if (!notification.isRead) {
                void markNotificationAsRead(notification.id).finally(() => {
                  void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
                })
              }
              void router.push(notification.link)
            },
          }
        : undefined,
      TOAST_DURATION_MS,
    )
  }

  function scheduleReconnect() {
    if (disposed || !person.value || reconnectTimer !== null) return
    const delay = retryDelay
    retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS)

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      if (disposed || !person.value) return
      void refreshTokens().finally(() => {
        if (!disposed && person.value) {
          connect()
        }
      })
    }, delay)
  }

  function connect() {
    if (disposed || !person.value) return
    disconnect()

    const es = new EventSource(NOTIFICATIONS_STREAM_URL, { withCredentials: true })
    source = es

    es.onopen = () => {
      retryDelay = INITIAL_RETRY_MS
      if (hadConnection) {
        void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      }
      hadConnection = true
    }

    es.addEventListener('notification', (event: MessageEvent<string>) => {
      try {
        const parsed: unknown = JSON.parse(event.data)
        if (isNotificationPayload(parsed)) {
          handleIncoming(parsed)
        }
      } catch {
        // Ignore malformed event payloads.
      }
    })

    es.onerror = () => {
      if (source !== es) return
      es.close()
      source = null
      scheduleReconnect()
    }
  }

  watch(
    () => person.value?.id ?? null,
    (personId) => {
      hadConnection = false
      retryDelay = INITIAL_RETRY_MS
      if (personId) {
        connect()
      } else {
        disconnect()
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    disposed = true
    disconnect()
  })
}
