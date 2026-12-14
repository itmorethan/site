import { request } from '@/shared/api/http'
import type { Language } from '@/shared/api/types'

export interface LanguagePayload {
  name: string
  version: string
  sourceFilename: string
  compileCommand: string | null
  runCommand: string
}

const base = (languageId: string) => `/api/languages/${encodeURIComponent(languageId)}`

export const getLanguages = (signal?: AbortSignal) => request<Language[]>('/api/languages', { signal })

export const getLanguage = (languageId: string, signal?: AbortSignal) => request<Language>(base(languageId), { signal })

export const createLanguage = (body: LanguagePayload) => request<Language>('/api/languages', { method: 'POST', body })

export const updateLanguage = (languageId: string, body: LanguagePayload) =>
  request<Language>(base(languageId), { method: 'PUT', body })

export const deleteLanguage = (languageId: string) => request<void>(base(languageId), { method: 'DELETE' })
