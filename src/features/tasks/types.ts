import type { PersonSummary } from '@/shared/api/types'

export interface Task {
  id: string
  name: string
  description: string | null
  timeLimit: number
  memoryLimit: number
  author: PersonSummary
}

export interface TestCase {
  id: string
  taskId: string
  input: string
  output: string
  hidden: boolean
}
