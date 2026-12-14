import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as applicationsApi from '@/features/applications/api/applications'
import * as formsApi from '@/features/applications/api/forms'
import * as resumesApi from '@/features/applications/api/resumes'
import type { ApplicationFormPayload, ScoreMetrics } from '@/features/applications/types'
import type { ApplicationStatus } from '@/shared/api/types'
import { applicationKeys, candidateDocKeys, personKeys, teamKeys, vacancyKeys } from '@/app/queryKeys'

export { applicationKeys }

export function useApplications(
  filter: MaybeRefOrGetter<applicationsApi.ApplicationFilter>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  return useQuery({
    queryKey: computed(() => applicationKeys.list(toValue(filter))),
    queryFn: ({ signal }) => applicationsApi.getApplications(toValue(filter), signal),
    enabled: computed(() => Boolean(toValue(enabled))),
    placeholderData: keepPreviousData,
  })
}

export function useApplication(applicationId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => applicationKeys.detail(toValue(applicationId))),
    queryFn: ({ signal }) => applicationsApi.getApplication(toValue(applicationId), signal),
    enabled: computed(() => Boolean(toValue(applicationId))),
  })
}

export function useApplicationScore(applicationId: MaybeRefOrGetter<string>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => applicationKeys.score(toValue(applicationId))),
    queryFn: ({ signal }) => applicationsApi.getApplicationScore(toValue(applicationId), signal),
    enabled: computed(() => Boolean(toValue(applicationId)) && Boolean(toValue(enabled))),
  })
}

export function useApplicationReviews(applicationId: MaybeRefOrGetter<string>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => applicationKeys.reviews(toValue(applicationId))),
    queryFn: ({ signal }) => applicationsApi.getApplicationReviews(toValue(applicationId), signal),
    enabled: computed(() => Boolean(toValue(applicationId)) && Boolean(toValue(enabled))),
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
      void queryClient.invalidateQueries({ queryKey: vacancyKeys.all })
      void queryClient.invalidateQueries({ queryKey: teamKeys.all })
      void queryClient.invalidateQueries({ queryKey: personKeys.all })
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
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => resumesApi.uploadResume(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.resumesAll })
    },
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
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.resumesAll })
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
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.formsAll })
    },
  })
}
