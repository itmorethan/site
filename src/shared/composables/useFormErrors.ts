import { ref } from 'vue'
import { ApiError } from '@/shared/api/http'

/** Tracks server-side field validation errors returned in ApiError.fieldErrors. */
export function useFormErrors() {
  const errors = ref<Record<string, string>>({})

  function clear() {
    errors.value = {}
  }

  function applyApiError(error: unknown): boolean {
    if (!(error instanceof ApiError) || !error.fieldErrors.length) {
      return false
    }
    const mapped: Record<string, string> = {}
    for (const item of error.fieldErrors) {
      mapped[item.field] = item.message
    }
    errors.value = mapped
    return true
  }

  return { errors, clear, applyApiError }
}
