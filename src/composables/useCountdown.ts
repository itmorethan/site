import { onBeforeUnmount, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'

export interface UseNowOptions {
  /** Whether the interval timer is active. Defaults to true. */
  enabled?: MaybeRefOrGetter<boolean>
  /** Tick interval in milliseconds. Defaults to 1000. */
  intervalMs?: number
  /** Optional deadline timestamp (ms); stops ticking and invokes onExpire once reached. */
  stopAt?: MaybeRefOrGetter<number | null>
  onExpire?: () => void
}

/** Reactive current timestamp (ms) that ticks on an interval and cleans up automatically. */
export function useNow(options: UseNowOptions = {}) {
  const { enabled = true, intervalMs = 1000, stopAt, onExpire } = options
  const nowMs = ref(Date.now())
  let timerId: ReturnType<typeof setInterval> | null = null

  function stop() {
    if (timerId !== null) {
      clearInterval(timerId)
      timerId = null
    }
  }

  function refresh() {
    nowMs.value = Date.now()
  }

  watch(
    () => [Boolean(toValue(enabled)), stopAt ? toValue(stopAt) : null] as const,
    ([active, deadline]) => {
      stop()
      if (!active) return
      nowMs.value = Date.now()
      timerId = setInterval(() => {
        nowMs.value = Date.now()
        if (deadline !== null && nowMs.value >= deadline) {
          stop()
          onExpire?.()
        }
      }, intervalMs)
    },
    { immediate: true },
  )

  onBeforeUnmount(stop)

  return { nowMs, refresh }
}

/** Formats remaining seconds as MM:SS or HH:MM:SS. */
export function formatCountdown(totalSeconds: number, showHoursWhenZero = false): string {
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(clamped / 3600)
  const minutes = Math.floor((clamped % 3600) / 60)
  const seconds = clamped % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  if (hours > 0 || showHoursWhenZero) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}
