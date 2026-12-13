import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/submissions'

export const submissionKeys = {
  all: ['submissions'] as const,
  list: (filter: api.SubmissionFilter) => ['submissions', 'list', filter] as const,
  detail: (id: string) => ['submissions', id] as const,
  source: (id: string) => ['submissions', id, 'source'] as const,
}

export function useSubmissions(filter: MaybeRefOrGetter<api.SubmissionFilter>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => submissionKeys.list(toValue(filter))),
    queryFn: ({ signal }) => api.getSubmissions(toValue(filter), signal),
    enabled: computed(() => Boolean(toValue(enabled))),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    refetchInterval(query) {
      const items = query.state.data?.content ?? []
      const hasPending = items.some((item) => item.status === 'QUEUED' || item.status === 'RUNNING')
      return hasPending ? 2500 : false
    },
  })
}

export function useSubmissionSource(submissionId: MaybeRefOrGetter<string | null>) {
  return useQuery({
    queryKey: computed(() => submissionKeys.source(toValue(submissionId) ?? '')),
    queryFn: ({ signal }) => api.getSubmissionSource(toValue(submissionId)!, signal),
    enabled: computed(() => Boolean(toValue(submissionId))),
    staleTime: Infinity,
  })
}

export function useCreateSubmission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.SubmissionCreatePayload) => api.createSubmission(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: submissionKeys.all })
    },
  })
}
