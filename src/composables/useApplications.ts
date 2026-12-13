import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as applicationsApi from '@/api/applications'
import * as formsApi from '@/api/forms'
import * as resumesApi from '@/api/resumes'
import type { ApplicationFormPayload } from '@/api/types'

export const applicationKeys = {
  all: ['applications'] as const,
  list: (filter: applicationsApi.ApplicationFilter) => ['applications', 'list', filter] as const,
  detail: (id: string) => ['applications', id] as const,
}

export function useApplications(filter: MaybeRefOrGetter<applicationsApi.ApplicationFilter>) {
  return useQuery({
    queryKey: computed(() => applicationKeys.list(toValue(filter))),
    queryFn: ({ signal }) => applicationsApi.getApplications(toValue(filter), signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useApplication(applicationId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => applicationKeys.detail(toValue(applicationId))),
    queryFn: ({ signal }) => applicationsApi.getApplication(toValue(applicationId), signal),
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
