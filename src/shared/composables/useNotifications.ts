import { readonly, ref } from 'vue'
import { getErrorMessage } from '@/shared/utils/errors'

export type NotificationKind = 'info' | 'warning' | 'danger' | 'success'

export interface NotificationItem {
  id: number
  kind: NotificationKind
  text: string
  action?: { label: string; run: () => void }
}

const DEFAULT_DURATION_MS: Record<NotificationKind, number> = {
  success: 4000,
  info: 4000,
  warning: 6000,
  danger: 8000,
}

const items = ref<NotificationItem[]>([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
let nextId = 1

function dismiss(id: number): void {
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
  items.value = items.value.filter((item) => item.id !== id)
}

function show(
  kind: NotificationKind,
  text: string,
  action?: NotificationItem['action'],
  durationMs: number | null = action ? null : DEFAULT_DURATION_MS[kind],
): number {
  const id = nextId++
  items.value = [...items.value, { id, kind, text, action }]
  if (durationMs !== null && durationMs > 0) {
    timers.set(
      id,
      setTimeout(() => dismiss(id), durationMs),
    )
  }
  return id
}

function notifyError(error: unknown, fallback: string): number {
  return show('danger', getErrorMessage(error, fallback))
}

function clear(): void {
  for (const timer of timers.values()) clearTimeout(timer)
  timers.clear()
  items.value = []
}

/** Global notification queue rendered once in the application shell. */
export function useNotifications() {
  return {
    notifications: readonly(items),
    show,
    notifyError,
    dismiss,
    clear,
  }
}
