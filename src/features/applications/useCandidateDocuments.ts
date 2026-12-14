import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed } from 'vue'
import * as formsApi from '@/features/applications/api/forms'
import * as resumesApi from '@/features/applications/api/resumes'
import type { ApplicationForm, ApplicationFormPayload, Resume } from '@/features/applications/types'
import { can } from '@/app/permissions'
import { workFormatLabel } from '@/shared/utils/format'
import { applicationKeys, candidateDocKeys } from '@/app/queryKeys'
import { useSession } from '@/features/auth/useSession'

const PAGE_SIZE = 100

export { candidateDocKeys }

export function formatFormTitle(form: ApplicationForm, index: number): string {
  const parts: string[] = []
  if (form.university) parts.push(form.university)
  if (form.workFormat) parts.push(workFormatLabel[form.workFormat])
  if (form.skillIds.length) parts.push(`навыков: ${form.skillIds.length}`)
  return parts.length ? parts.join(' · ') : `Анкета #${index + 1}`
}

export function useCandidateDocuments() {
  const { person } = useSession()
  const queryClient = useQueryClient()

  const isCandidate = computed(() => can.isCandidate(person.value))
  const personId = computed(() => person.value?.id ?? '')

  const resumesQuery = useQuery({
    queryKey: computed(() => candidateDocKeys.resumes(personId.value)),
    queryFn: ({ signal }) => resumesApi.getResumes({ size: PAGE_SIZE }, signal),
    enabled: isCandidate,
    staleTime: 60_000,
  })

  const formsQuery = useQuery({
    queryKey: computed(() => candidateDocKeys.forms(personId.value)),
    queryFn: ({ signal }) => formsApi.getForms({ size: PAGE_SIZE }, signal),
    enabled: isCandidate,
    staleTime: 60_000,
  })

  const resumes = computed<Resume[]>(() => resumesQuery.data.value?.content ?? [])
  const forms = computed<ApplicationForm[]>(() => formsQuery.data.value?.content ?? [])

  const loading = computed(() => isCandidate.value && (resumesQuery.isPending.value || formsQuery.isPending.value))

  const uploadResumeMutation = useMutation({
    mutationFn: (file: File) => resumesApi.uploadResume(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.resumesAll })
    },
  })

  const updateResumeMutation = useMutation({
    mutationFn: ({ resumeId, file }: { resumeId: string; file: File }) => resumesApi.updateResume(resumeId, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.resumesAll })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })

  const createFormMutation = useMutation({
    mutationFn: (payload: ApplicationFormPayload) => formsApi.createForm(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.formsAll })
    },
  })

  const updateFormMutation = useMutation({
    mutationFn: ({ formId, payload }: { formId: string; payload: ApplicationFormPayload }) =>
      formsApi.updateForm(formId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.formsAll })
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all })
    },
  })

  return {
    resumes,
    forms,
    loading,
    uploadResumeMutation,
    updateResumeMutation,
    createFormMutation,
    updateFormMutation,
  }
}
