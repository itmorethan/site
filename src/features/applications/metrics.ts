import type { ScoreMetrics } from '@/features/applications/types'

/** HR scoring metrics in display order. Scale 0–100 (backend contract). */
export const SCORE_METRICS: { key: keyof ScoreMetrics; label: string }[] = [
  { key: 'motivation', label: 'Мотивация' },
  { key: 'softSkills', label: 'Soft skills' },
  { key: 'hardSkills', label: 'Hard skills' },
  { key: 'jobExp', label: 'Опыт работы' },
  { key: 'petProjects', label: 'Pet-проекты' },
  { key: 'workFormat', label: 'Совпадение по формату' },
]

export const SCORE_MAX = 100
export const SCORE_STEP = 5

export function averageScore(metrics: ScoreMetrics | null | undefined): number | null {
  if (!metrics) return null
  const values = SCORE_METRICS.map((m) => metrics[m.key])
  return values.reduce((sum, v) => sum + v, 0) / values.length
}
