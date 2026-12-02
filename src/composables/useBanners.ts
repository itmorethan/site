import { ref } from 'vue'

export type BannerKind = 'info' | 'warning' | 'danger' | 'success'

export interface Banner {
  id: number
  kind: BannerKind
  text: string
  action?: { label: string; run: () => void }
}

/** System messages shown at the top of the working area. */
export function useBanners() {
  const banners = ref<Banner[]>([])
  let nextId = 1

  function show(kind: BannerKind, text: string, action?: Banner['action']): void {
    banners.value = [...banners.value, { id: nextId++, kind, text, action }]
  }

  function dismiss(id: number): void {
    banners.value = banners.value.filter((banner) => banner.id !== id)
  }

  return { banners, show, dismiss }
}
