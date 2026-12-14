import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as companiesApi from '@/features/catalogs/api/companies'
import * as languagesApi from '@/features/catalogs/api/languages'
import * as skillsApi from '@/features/catalogs/api/skills'
import { catalogKeys } from '@/app/queryKeys'

export { catalogKeys }

export function useSkills() {
  return useQuery({
    queryKey: catalogKeys.skills,
    queryFn: ({ signal }) => skillsApi.getSkills(undefined, signal),
    staleTime: 5 * 60_000,
  })
}

export function useCompanies(filter?: MaybeRefOrGetter<companiesApi.CompanyFilter | undefined>) {
  return useQuery({
    queryKey: computed(() => catalogKeys.companies(toValue(filter))),
    queryFn: ({ signal }) => companiesApi.getCompanies(toValue(filter), signal),
    staleTime: 5 * 60_000,
  })
}

export function useLanguages() {
  return useQuery({
    queryKey: catalogKeys.languages,
    queryFn: ({ signal }) => languagesApi.getLanguages(signal),
    staleTime: 5 * 60_000,
  })
}

export function useCreateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => companiesApi.createCompany(name),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.companiesAll }),
  })
}

export function useUpdateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ companyId, name }: { companyId: string; name: string }) => companiesApi.updateCompany(companyId, name),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.companiesAll }),
  })
}

export function useDeleteCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (companyId: string) => companiesApi.deleteCompany(companyId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.companiesAll }),
  })
}

export function useCreateSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: skillsApi.SkillPayload) => skillsApi.createSkill(body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.skills }),
  })
}

export function useUpdateSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ skillId, body }: { skillId: string; body: skillsApi.SkillPayload }) =>
      skillsApi.updateSkill(skillId, body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.skills }),
  })
}

export function useDeleteSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (skillId: string) => skillsApi.deleteSkill(skillId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.skills }),
  })
}

export function useCreateLanguage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: languagesApi.LanguagePayload) => languagesApi.createLanguage(body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.languages }),
  })
}

export function useUpdateLanguage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ languageId, body }: { languageId: string; body: languagesApi.LanguagePayload }) =>
      languagesApi.updateLanguage(languageId, body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.languages }),
  })
}

export function useDeleteLanguage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (languageId: string) => languagesApi.deleteLanguage(languageId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: catalogKeys.languages }),
  })
}
