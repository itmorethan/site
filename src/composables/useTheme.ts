import { computed, ref, watchEffect } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')
const stored = ref<Theme | null>(localStorage.getItem(STORAGE_KEY) as Theme | null)
const system = ref<Theme>(media.matches ? 'dark' : 'light')
media.addEventListener('change', (event) => {
  system.value = event.matches ? 'dark' : 'light'
})

const theme = computed<Theme>(() => stored.value ?? system.value)
let applied = false

/** Light or dark theme: the operating system decides until the user switches it. */
export function useTheme() {
  function apply(): void {
    if (applied) return
    applied = true
    watchEffect(() => {
      document.documentElement.dataset.theme = theme.value
    })
  }

  function toggle(): void {
    stored.value = theme.value === 'dark' ? 'light' : 'dark'
    localStorage.setItem(STORAGE_KEY, stored.value)
  }

  return { theme, isDark: computed(() => theme.value === 'dark'), toggle, apply }
}
