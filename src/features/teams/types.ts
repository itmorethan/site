import type { Company, PersonSummary } from '@/shared/api/types'

export interface Team {
  id: string
  name: string
  company: Company
  teamlead: PersonSummary
}
