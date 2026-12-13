import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, ref, watch } from 'vue'
import * as formsApi from '@/api/forms'
import * as resumesApi from '@/api/resumes'
import type { ApplicationForm, ApplicationFormPayload, Resume } from '@/api/types'
import { workFormatLabel } from '@/utils/format'
import { useApplications } from './useApplications'
import { useSession } from './useSession'

const RESUMES_KEY_PREFIX = 'candidate_resumes:'
const FORMS_KEY_PREFIX = 'candidate_forms:'

function readIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function writeIds(key: string, ids: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

const storedResumeIds = ref<string[]>([])
const storedFormIds = ref<string[]>([])
let activePersonId: string | null = null

function syncStorageFor(personId: string | null) {
  if (activePersonId === personId) return
  activePersonId = personId
  if (!personId) {
    storedResumeIds.value = []
    storedFormIds.value = []
    return
  }
  storedResumeIds.value = readIds(`${RESUMES_KEY_PREFIX}${personId}`)
  storedFormIds.value = readIds(`${FORMS_KEY_PREFIX}${personId}`)
}

function rememberResumeId(personId: string | undefined, resumeId: string) {
  if (!personId) return
  syncStorageFor(personId)
  if (!storedResumeIds.value.includes(resumeId)) {
    storedResumeIds.value = [resumeId, ...storedResumeIds.value]
    writeIds(`${RESUMES_KEY_PREFIX}${personId}`, storedResumeIds.value)
  }
}

function rememberFormId(personId: string | undefined, formId: string) {
  if (!personId) return
  syncStorageFor(personId)
  if (!storedFormIds.value.includes(formId)) {
    storedFormIds.value = [formId, ...storedFormIds.value]
    writeIds(`${FORMS_KEY_PREFIX}${personId}`, storedFormIds.value)
  }
}

export const candidateDocKeys = {
  resumes: (personId: string, ids: string[]) => ['candidate-resumes', personId, ids] as const,
  forms: (personId: string, ids: string[]) => ['candidate-forms', personId, ids] as const,
}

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

  const isCandidate = computed(() => person.value?.role === 'CANDIDATE')
  const personId = computed(() => person.value?.id ?? '')

  watch(
    personId,
    (id) => {
      syncStorageFor(id || null)
    },
    { immediate: true },
  )

  const applicationsQuery = useApplications({ size: 100 }, isCandidate)

  const appResumesById = computed(() => {
    const map = new Map<string, Resume>()
    for (const app of applicationsQuery.data.value?.content ?? []) {
      map.set(app.resume.id, app.resume)
    }
    return map
  })

  const appFormsById = computed(() => {
    const map = new Map<string, ApplicationForm>()
    for (const app of applicationsQuery.data.value?.content ?? []) {
      map.set(app.form.id, app.form)
    }
    return map
  })

  const allResumeIds = computed(() => {
    const set = new Set<string>(storedResumeIds.value)
    for (const id of appResumesById.value.keys()) set.add(id)
    return Array.from(set)
  })

  const allFormIds = computed(() => {
    const set = new Set<string>(storedFormIds.value)
    for (const id of appFormsById.value.keys()) set.add(id)
    return Array.from(set)
  })

  const resumesQuery = useQuery({
    queryKey: computed(() => candidateDocKeys.resumes(personId.value, allResumeIds.value)),
    queryFn: async ({ signal }) => {
      const results = await Promise.allSettled(allResumeIds.value.map((id) => resumesApi.getResume(id, signal)))
      const list: Resume[] = []
      results.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
          list.push(result.value)
        } else {
          const fallback = appResumesById.value.get(allResumeIds.value[idx])
          if (fallback) list.push(fallback)
        }
      })
      return list
    },
    enabled: computed(() => isCandidate.value && allResumeIds.value.length > 0),
    staleTime: 60_000,
  })

  const formsQuery = useQuery({
    queryKey: computed(() => candidateDocKeys.forms(personId.value, allFormIds.value)),
    queryFn: async ({ signal }) => {
      const results = await Promise.allSettled(allFormIds.value.map((id) => formsApi.getForm(id, signal)))
      const list: ApplicationForm[] = []
      results.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
          list.push(result.value)
        } else {
          const fallback = appFormsById.value.get(allFormIds.value[idx])
          if (fallback) list.push(fallback)
        }
      })
      return list
    },
    enabled: computed(() => isCandidate.value && allFormIds.value.length > 0),
    staleTime: 60_000,
  })

  const resumes = computed<Resume[]>(() => {
    if (resumesQuery.data.value) return resumesQuery.data.value
    return Array.from(appResumesById.value.values())
  })

  const forms = computed<ApplicationForm[]>(() => {
    if (formsQuery.data.value) return formsQuery.data.value
    return Array.from(appFormsById.value.values())
  })

  const loading = computed(
    () =>
      applicationsQuery.isPending.value ||
      (allResumeIds.value.length > 0 && resumesQuery.isPending.value) ||
      (allFormIds.value.length > 0 && formsQuery.isPending.value),
  )

  const uploadResumeMutation = useMutation({
    mutationFn: (file: File) => resumesApi.uploadResume(file),
    onSuccess: (created) => {
      rememberResumeId(person.value?.id, created.id)
      void queryClient.invalidateQueries({ queryKey: ['candidate-resumes'] })
    },
  })

  const updateResumeMutation = useMutation({
    mutationFn: ({ resumeId, file }: { resumeId: string; file: File }) => resumesApi.updateResume(resumeId, file),
    onSuccess: (updated) => {
      rememberResumeId(person.value?.id, updated.id)
      void queryClient.invalidateQueries({ queryKey: ['candidate-resumes'] })
    },
  })

  const createFormMutation = useMutation({
    mutationFn: (payload: ApplicationFormPayload) => formsApi.createForm(payload),
    onSuccess: (created) => {
      rememberFormId(person.value?.id, created.id)
      void queryClient.invalidateQueries({ queryKey: ['candidate-forms'] })
    },
  })

  const updateFormMutation = useMutation({
    mutationFn: ({ formId, payload }: { formId: string; payload: ApplicationFormPayload }) =>
      formsApi.updateForm(formId, payload),
    onSuccess: (updated) => {
      rememberFormId(person.value?.id, updated.id)
      void queryClient.invalidateQueries({ queryKey: ['candidate-forms'] })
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
