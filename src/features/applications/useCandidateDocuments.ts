import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed } from 'vue'
import * as formsApi from '@/features/applications/api/forms'
import * as resumesApi from '@/features/applications/api/resumes'
import type { ApplicationForm, ApplicationFormPayload, Resume } from '@/features/applications/types'
import { can } from '@/app/permissions'
import { formatDate } from '@/shared/utils/format'
import { applicationKeys, candidateDocKeys } from '@/app/queryKeys'
import { useSession } from '@/features/auth/useSession'

const PAGE_SIZE = 100

export { candidateDocKeys }

export function formatFormTitle(form: ApplicationForm): string {
  return form.name ?? `Анкета от ${formatDate(form.createdAt)}`
}

export function formatActiveUsage(count: number): string {
  const singular = count % 10 === 1 && count % 100 !== 11
  if (count === 1) return 'Прикреплено к активному отклику'
  return `Прикреплено к ${count} ${singular ? 'активному отклику' : 'активным откликам'}`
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

  const deleteResumeMutation = useMutation({
    mutationFn: (resumeId: string) => resumesApi.deleteResume(resumeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.resumesAll })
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

  const deleteFormMutation = useMutation({
    mutationFn: (formId: string) => formsApi.deleteForm(formId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: candidateDocKeys.formsAll })
    },
  })

  return {
    resumes,
    forms,
    loading,
    uploadResumeMutation,
    deleteResumeMutation,
    createFormMutation,
    updateFormMutation,
    deleteFormMutation,
  }
}
