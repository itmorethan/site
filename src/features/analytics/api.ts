import { request } from '@/shared/api/http'
import type { HiringStatistics, PersonStatistics } from '@/features/analytics/types'
import type { Granularity } from '@/shared/api/types'

export interface HiringAnalyticsQuery {
  from: string
  to: string
  teamId?: string
}

export interface PersonAnalyticsQuery {
  from: string
  to: string
  granularity: Granularity
}

export const getHiringStatistics = (query: HiringAnalyticsQuery, signal?: AbortSignal) =>
  request<HiringStatistics>('/api/analytics/hiring', { query: { ...query }, signal })

export const getPersonStatistics = (personId: string, query: PersonAnalyticsQuery, signal?: AbortSignal) =>
  request<PersonStatistics>(`/api/analytics/persons/${encodeURIComponent(personId)}/statistics`, {
    query: { ...query },
    signal,
  })
