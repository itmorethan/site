import { onBeforeUnmount, ref } from 'vue'

export type BannerKind = 'info' | 'warning' | 'danger' | 'success'

export interface Banner {
  id: number
  kind: BannerKind
  text: string
  action?: { label: string; run: () => void }
}

const DEFAULT_DURATION_MS: Record<BannerKind, number> = {
  success: 4000,
  info: 4000,
  warning: 6000,
  danger: 8000,
}

/** System messages shown at the top of the working area with automatic dismissal. */
export function useBanners() {
  const banners = ref<Banner[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  let nextId = 1

  function dismiss(id: number): void {
    const timer = timers.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.delete(id)
    }
    banners.value = banners.value.filter((banner) => banner.id !== id)
  }

  function show(
    kind: BannerKind,
    text: string,
    action?: Banner['action'],
    durationMs: number | null = action ? null : DEFAULT_DURATION_MS[kind],
  ): void {
    const id = nextId++
    banners.value = [...banners.value, { id, kind, text, action }]
    if (durationMs !== null && durationMs > 0) {
      timers.set(
        id,
        setTimeout(() => dismiss(id), durationMs),
      )
    }
  }

  onBeforeUnmount(() => {
    for (const timer of timers.values()) clearTimeout(timer)
    timers.clear()
  })

  return { banners, show, dismiss }
}
