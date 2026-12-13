import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/vacancies'
import type { VacancyStatus } from '@/api/types'
import { applicationKeys } from './useApplications'

export const vacancyKeys = {
  all: ['vacancies'] as const,
  list: (filter: api.VacancyFilter) => ['vacancies', 'list', filter] as const,
  detail: (id: string) => ['vacancies', id] as const,
  contests: (id: string) => ['vacancies', id, 'contests'] as const,
  leaderboard: (id: string, filter: api.LeaderboardFilter) => ['vacancies', id, 'leaderboard', filter] as const,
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
    enabled: computed(() => Boolean(toValue(vacancyId))),
    staleTime: 60_000,
  })
}

export function useVacancyLeaderboard(
  vacancyId: MaybeRefOrGetter<string>,
  filter: MaybeRefOrGetter<api.LeaderboardFilter>,
) {
  return useQuery({
    queryKey: computed(() => vacancyKeys.leaderboard(toValue(vacancyId), toValue(filter))),
    queryFn: ({ signal }) => api.getVacancyLeaderboard(toValue(vacancyId), toValue(filter), signal),
    enabled: computed(() => Boolean(toValue(vacancyId))),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  })
}

export function useCreateVacancy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.VacancyPayload) => api.createVacancy(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(vacancyKeys.detail(created.id), created)
      void queryClient.invalidateQueries({ queryKey: vacancyKeys.all })
    },
  })
}

export function useUpdateVacancy(vacancyId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.VacancyPayload) => api.updateVacancy(toValue(vacancyId), payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(vacancyKeys.detail(updated.id), updated)
      void queryClient.invalidateQueries({ queryKey: vacancyKeys.all })
    },
  })
}

export function useDeleteVacancy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vacancyId: string) => api.deleteVacancy(vacancyId),
    onSuccess: (_data, vacancyId) => {
      queryClient.removeQueries({ queryKey: vacancyKeys.detail(vacancyId) })
      void queryClient.invalidateQueries({ queryKey: vacancyKeys.all })
    },
  })
}

export function useUpdateVacancyStatus(vacancyId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (status: VacancyStatus) => api.updateVacancyStatus(toValue(vacancyId), status),
    onSuccess: (result) => {
      queryClient.setQueryData(vacancyKeys.detail(result.vacancy.id), result.vacancy)
      void queryClient.invalidateQueries({ queryKey: vacancyKeys.all })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })
}

export function useAttachContestToVacancy(vacancyId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (contestId: string) => api.attachContestToVacancy(toValue(vacancyId), contestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vacancyKeys.contests(toValue(vacancyId)) })
    },
  })
}

export function useDetachContestFromVacancy(vacancyId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (contestId: string) => api.detachContestFromVacancy(toValue(vacancyId), contestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vacancyKeys.contests(toValue(vacancyId)) })
    },
  })
}
