import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/interviews'
import type { Interview } from '@/api/types'

export const interviewKeys = {
  all: ['interviews'] as const,
  detail: (id: string) => ['interviews', id] as const,
  participants: (id: string) => ['interviews', id, 'participants'] as const,
  code: (id: string) => ['interviews', id, 'code'] as const,
  feedback: (id: string) => ['interviews', id, 'feedback'] as const,
  languages: ['languages'] as const,
}

export function useInterviews() {
  return useQuery({
    queryKey: interviewKeys.all,
    queryFn: ({ signal }) => api.getInterviews(signal).then((page) => page.content),
    staleTime: 30_000,
  })
}

export function useInterview(interviewId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: computed(() => interviewKeys.detail(toValue(interviewId))),
    queryFn: ({ signal }) => api.getInterview(toValue(interviewId), signal),
    initialData: () =>
      queryClient.getQueryData<Interview[]>(interviewKeys.all)?.find((item) => item.id === toValue(interviewId)),
    initialDataUpdatedAt: () => queryClient.getQueryState(interviewKeys.all)?.dataUpdatedAt,
    staleTime: 30_000,
  })
}

export function useLanguages() {
  return useQuery({
    queryKey: interviewKeys.languages,
    queryFn: ({ signal }) => api.getLanguages(signal),
    staleTime: Infinity,
    gcTime: Infinity,
  })
}

export function useInterviewCode(interviewId: MaybeRefOrGetter<string | null>) {
  return useQuery({
    queryKey: computed(() => interviewKeys.code(toValue(interviewId) ?? '')),
    queryFn: ({ signal }) => api.getCode(toValue(interviewId)!, signal),
    enabled: computed(() => Boolean(toValue(interviewId))),
    staleTime: Infinity,
  })
}

export function useParticipants(interviewId: MaybeRefOrGetter<string>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => interviewKeys.participants(toValue(interviewId))),
    queryFn: ({ signal }) => api.getParticipants(toValue(interviewId), signal),
    enabled: computed(() => Boolean(toValue(enabled))),
    staleTime: 15_000,
  })
}

export function useExtendInterview(interviewId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (minutes: number) => api.extend(toValue(interviewId), minutes),
    onSuccess: (updated) => {
      queryClient.setQueryData(interviewKeys.detail(updated.id), updated)
      void queryClient.invalidateQueries({ queryKey: interviewKeys.all })
    },
  })
}

export function useUpdateInterviewStatus(interviewId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (status: 'COMPLETED' | 'CANCELLED') => api.updateStatus(toValue(interviewId), status),
    onSuccess: (updated) => {
      queryClient.setQueryData(interviewKeys.detail(updated.id), updated)
      void queryClient.invalidateQueries({ queryKey: interviewKeys.all })
    },
  })
}

export function useInviteParticipant(interviewId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (personId: string) => api.inviteParticipant(toValue(interviewId), personId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: interviewKeys.participants(toValue(interviewId)) })
    },
  })
}

export function useRemoveParticipant(interviewId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (personId: string) => api.removeParticipant(toValue(interviewId), personId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: interviewKeys.participants(toValue(interviewId)) })
    },
  })
}

export function useInvalidateInterview() {
  const queryClient = useQueryClient()
  return (interviewId: string) => {
    void queryClient.invalidateQueries({ queryKey: interviewKeys.detail(interviewId) })
    void queryClient.invalidateQueries({ queryKey: interviewKeys.all })
  }
}

export function useScheduleInterview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.ScheduleInterviewPayload) => api.scheduleInterview(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(interviewKeys.detail(created.id), created)
      void queryClient.invalidateQueries({ queryKey: interviewKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}

export function useInterviewFeedback(interviewId: MaybeRefOrGetter<string | null>) {
  return useQuery({
    queryKey: computed(() => interviewKeys.feedback(toValue(interviewId) ?? '')),
    queryFn: ({ signal }) => api.getInterviewFeedback(toValue(interviewId)!, signal),
    enabled: computed(() => Boolean(toValue(interviewId))),
    staleTime: 30_000,
  })
}

export function useSaveInterviewFeedback(interviewId: MaybeRefOrGetter<string | null>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.InterviewFeedbackPayload) => api.saveInterviewFeedback(toValue(interviewId)!, payload),
    onSuccess: (saved) => {
      const id = toValue(interviewId)
      if (id) {
        queryClient.setQueryData(interviewKeys.feedback(id), saved)
        void queryClient.invalidateQueries({ queryKey: interviewKeys.detail(id) })
      }
      void queryClient.invalidateQueries({ queryKey: interviewKeys.all })
    },
  })
}
