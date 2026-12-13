import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as companiesApi from '@/api/companies'
import * as skillsApi from '@/api/skills'

export const catalogKeys = {
  skills: ['skills'] as const,
  companies: (filter?: companiesApi.CompanyFilter) => ['companies', filter ?? {}] as const,
}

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
