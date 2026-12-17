import { keepPreviousData, useQueries, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/features/analytics/api'
import { analyticsKeys } from '@/app/queryKeys'

export { analyticsKeys }

export function useHiringStatistics(query: MaybeRefOrGetter<api.HiringAnalyticsQuery>) {
  return useQuery({
    queryKey: computed(() => analyticsKeys.hiring(toValue(query))),
    queryFn: ({ signal }) => api.getHiringStatistics(toValue(query), signal),
    enabled: computed(() => {
      const q = toValue(query)
      return Boolean(q.from && q.to)
    }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}

export function usePersonStatistics(
  personId: MaybeRefOrGetter<string>,
  query: MaybeRefOrGetter<api.PersonAnalyticsQuery>,
) {
  return useQuery({
    queryKey: computed(() => analyticsKeys.person(toValue(personId), toValue(query))),
    queryFn: ({ signal }) => api.getPersonStatistics(toValue(personId), toValue(query), signal),
    enabled: computed(() => {
      const q = toValue(query)
      return Boolean(toValue(personId) && q.from && q.to)
    }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}

export function usePersonsStatistics(
  personIds: MaybeRefOrGetter<readonly string[]>,
  query: MaybeRefOrGetter<api.PersonAnalyticsQuery>,
) {
  return useQueries({
    queries: computed(() => {
      const q = toValue(query)
      const hasRange = Boolean(q.from && q.to && q.from <= q.to)
      return toValue(personIds).map((personId) => ({
        queryKey: analyticsKeys.person(personId, q),
        queryFn: ({ signal }: { signal: AbortSignal }) => api.getPersonStatistics(personId, q, signal),
        enabled: Boolean(personId) && hasRange,
        placeholderData: keepPreviousData,
        staleTime: 60_000,
      }))
    }),
  })
}
