import { onScopeDispose, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'

/** Mirrors `source` after `delayMs` of inactivity; exposes `flush` for immediate submit/reset. */
export function useDebouncedRef<T>(
  source: MaybeRefOrGetter<T>,
  delayMs = 350,
  onCommit?: () => void,
) {
  const debounced = ref(toValue(source)) as Ref<T>
  let timer: ReturnType<typeof setTimeout> | null = null

  function cancel() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  watch(
    () => toValue(source),
    (value) => {
      cancel()
      timer = setTimeout(() => {
        timer = null
        debounced.value = value
        onCommit?.()
      }, delayMs)
    },
  )

  function flush() {
    cancel()
    debounced.value = toValue(source)
    onCommit?.()
  }

  onScopeDispose(cancel)

  return { value: debounced, flush }
}
