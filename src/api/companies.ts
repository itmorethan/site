import { request } from './http'
import type { Company, Page, SortDirection } from './types'

export interface CompanyFilter {
  page?: number
  size?: number
  sort?: string
  order?: SortDirection
  search?: string
}

export const getCompanies = (query?: CompanyFilter, signal?: AbortSignal) =>
  request<Page<Company>>('/api/companies', { query: { ...query }, signal })

export const getCompany = (companyId: string, signal?: AbortSignal) =>
  request<Company>(`/api/companies/${encodeURIComponent(companyId)}`, { signal })
