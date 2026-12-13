import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/analytics'

export const analyticsKeys = {
  hiring: (query: api.HiringAnalyticsQuery) => ['analytics', 'hiring', query] as const,
  person: (personId: string, query: api.PersonAnalyticsQuery) => ['analytics', 'person', personId, query] as const,
}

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
