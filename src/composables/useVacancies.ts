import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/vacancies'

export const vacancyKeys = {
  all: ['vacancies'] as const,
  list: (filter: api.VacancyFilter) => ['vacancies', 'list', filter] as const,
  detail: (id: string) => ['vacancies', id] as const,
  contests: (id: string) => ['vacancies', id, 'contests'] as const,
}

export function useVacancies(filter: MaybeRefOrGetter<api.VacancyFilter>) {
  return useQuery({
    queryKey: computed(() => vacancyKeys.list(toValue(filter))),
    queryFn: ({ signal }) => api.getVacancies(toValue(filter), signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useVacancy(vacancyId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => vacancyKeys.detail(toValue(vacancyId))),
    queryFn: ({ signal }) => api.getVacancy(toValue(vacancyId), signal),
    enabled: computed(() => Boolean(toValue(vacancyId))),
    staleTime: 30_000,
  })
}

export function useVacancyContests(vacancyId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => vacancyKeys.contests(toValue(vacancyId))),
    queryFn: ({ signal }) => api.getVacancyContests(toValue(vacancyId), signal),
    staleTime: 60_000,
  })
}
