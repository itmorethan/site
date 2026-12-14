import { request } from '@/shared/api/http'
import type { Company, Page, SortDirection } from '@/shared/api/types'

export interface CompanyFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  search?: string
}

const base = (companyId: string) => `/api/companies/${encodeURIComponent(companyId)}`

export const getCompanies = (query?: CompanyFilter, signal?: AbortSignal) =>
  request<Page<Company>>('/api/companies', { query: { ...query }, signal })

export const getCompany = (companyId: string, signal?: AbortSignal) => request<Company>(base(companyId), { signal })

export const createCompany = (name: string) => request<Company>('/api/companies', { method: 'POST', body: { name } })

export const updateCompany = (companyId: string, name: string) =>
  request<Company>(base(companyId), { method: 'PUT', body: { name } })

export const deleteCompany = (companyId: string) => request<void>(base(companyId), { method: 'DELETE' })
