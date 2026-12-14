import { ApiError } from '@/shared/api/http'

/** Extracts a user-facing message from an unknown error, falling back when it is not an ApiError. */
export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}
