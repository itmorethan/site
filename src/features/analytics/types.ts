import type { ApplicationStatus, Granularity, PersonSummary } from '@/shared/api/types'

export interface HiringStatistics {
  from: string
  to: string
  openVacancies: number
  closedVacancies: number
  applications: {
    total: number
    byStatus: Partial<Record<ApplicationStatus, number>>
  }
}

export interface ActivityMetrics {
  countOpenedPr: number
  countClosedPr: number
  countReviewedPr: number
  countCommits: number
}

export interface ProductivityPoint extends ActivityMetrics {
  periodStart: string
}

export interface PersonStatistics {
  person: PersonSummary
  totals: ActivityMetrics
  points: ProductivityPoint[]
  granularity: Granularity
}
