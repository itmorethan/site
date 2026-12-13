import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as applicationsApi from '@/api/applications'
import * as formsApi from '@/api/forms'
import * as resumesApi from '@/api/resumes'
import type { ApplicationFormPayload, ApplicationStatus, ScoreMetrics } from '@/api/types'

export const applicationKeys = {
  all: ['applications'] as const,
  list: (filter: applicationsApi.ApplicationFilter) => ['applications', 'list', filter] as const,
  detail: (id: string) => ['applications', id] as const,
  score: (id: string) => ['applications', id, 'score'] as const,
  reviews: (id: string) => ['applications', id, 'responses'] as const,
}

export function useApplications(
  filter: MaybeRefOrGetter<applicationsApi.ApplicationFilter>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  return useQuery({
    queryKey: computed(() => applicationKeys.list(toValue(filter))),
    queryFn: ({ signal }) => applicationsApi.getApplications(toValue(filter), signal),
    enabled: computed(() => Boolean(toValue(enabled))),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useApplication(applicationId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => applicationKeys.detail(toValue(applicationId))),
    queryFn: ({ signal }) => applicationsApi.getApplication(toValue(applicationId), signal),
    enabled: computed(() => Boolean(toValue(applicationId))),
    staleTime: 30_000,
  })
}

export function useApplicationScore(applicationId: MaybeRefOrGetter<string>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => applicationKeys.score(toValue(applicationId))),
    queryFn: ({ signal }) => applicationsApi.getApplicationScore(toValue(applicationId), signal),
    enabled: computed(() => Boolean(toValue(applicationId)) && Boolean(toValue(enabled))),
    staleTime: 30_000,
  })
}

export function useApplicationReviews(applicationId: MaybeRefOrGetter<string>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => applicationKeys.reviews(toValue(applicationId))),
    queryFn: ({ signal }) => applicationsApi.getApplicationReviews(toValue(applicationId), signal),
    enabled: computed(() => Boolean(toValue(applicationId)) && Boolean(toValue(enabled))),
    staleTime: 30_000,
  })
}

export function useCreateApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: applicationsApi.ApplicationCreatePayload) => applicationsApi.createApplication(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(applicationKeys.detail(created.id), created)
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })
}

export function useTakeNextApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => applicationsApi.takeNextApplication(),
    onSuccess: (app) => {
      if (app) queryClient.setQueryData(applicationKeys.detail(app.id), app)
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })
}

export function useUpdateApplicationStatus(applicationId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (status: ApplicationStatus) => applicationsApi.updateApplicationStatus(toValue(applicationId), status),
    onSuccess: () => {
      const id = toValue(applicationId)
      void queryClient.invalidateQueries({ queryKey: applicationKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })
}

export function useHireCandidate(applicationId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (closeVacancy: boolean) => applicationsApi.hireCandidate(toValue(applicationId), closeVacancy),
    onSuccess: () => {
      const id = toValue(applicationId)
      void queryClient.invalidateQueries({ queryKey: applicationKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['vacancies'] })
      void queryClient.invalidateQueries({ queryKey: ['teams'] })
      void queryClient.invalidateQueries({ queryKey: ['persons'] })
    },
  })
}

export function useCreateApplicationReview(applicationId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ScoreMetrics) => applicationsApi.createApplicationReview(toValue(applicationId), body),
    onSuccess: () => {
      const id = toValue(applicationId)
      void queryClient.invalidateQueries({ queryKey: applicationKeys.reviews(id) })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.score(id) })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.detail(id) })
    },
  })
}

export function useUpdateApplicationReview(applicationId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ responseId, body }: { responseId: string; body: ScoreMetrics }) =>
      applicationsApi.updateApplicationReview(toValue(applicationId), responseId, body),
    onSuccess: () => {
      const id = toValue(applicationId)
      void queryClient.invalidateQueries({ queryKey: applicationKeys.reviews(id) })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.score(id) })
    },
  })
}

export function useDeleteApplicationReview(applicationId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (responseId: string) => applicationsApi.deleteApplicationReview(toValue(applicationId), responseId),
    onSuccess: () => {
      const id = toValue(applicationId)
      void queryClient.invalidateQueries({ queryKey: applicationKeys.reviews(id) })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.score(id) })
    },
  })
}

export function useUploadResume() {
  return useMutation({
    mutationFn: (file: File) => resumesApi.uploadResume(file),
  })
}

export function useUpdateResume(applicationId?: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ resumeId, file }: { resumeId: string; file: File }) => resumesApi.updateResume(resumeId, file),
    onSuccess: () => {
      if (applicationId) {
        void queryClient.invalidateQueries({ queryKey: applicationKeys.detail(toValue(applicationId)) })
      }
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })
}

export function useUpdateForm(applicationId?: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ formId, body }: { formId: string; body: ApplicationFormPayload }) => formsApi.updateForm(formId, body),
    onSuccess: () => {
      if (applicationId) {
        void queryClient.invalidateQueries({ queryKey: applicationKeys.detail(toValue(applicationId)) })
      }
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })
}
