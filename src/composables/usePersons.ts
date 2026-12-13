import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/persons'

export const personKeys = {
  all: ['persons'] as const,
  list: (filter: api.PersonFilter) => ['persons', 'list', filter] as const,
  detail: (id: string) => ['persons', id] as const,
}

export function usePersons(filter: MaybeRefOrGetter<api.PersonFilter>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => personKeys.list(toValue(filter))),
    queryFn: ({ signal }) => api.getPersons(toValue(filter), signal),
    enabled: computed(() => Boolean(toValue(enabled))),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useCreatePerson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.PersonCreatePayload) => api.createPerson(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: personKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

export function useUpdatePerson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ personId, body }: { personId: string; body: api.PersonUpdatePayload }) =>
      api.updatePerson(personId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: personKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

export function useDeletePerson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (personId: string) => api.deletePerson(personId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: personKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

export function useDismissPerson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (personId: string) => api.dismissPerson(personId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: personKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}
