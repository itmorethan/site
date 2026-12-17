import { request } from '@/shared/api/http'
import type { RunnerServer } from '@/features/cluster/types'

const base = (runnerServerId: string) => `/api/runner-servers/${encodeURIComponent(runnerServerId)}`

export const getRunnerServers = (signal?: AbortSignal) => request<RunnerServer[]>('/api/runner-servers', { signal })

export const getRunnerServer = (runnerServerId: string, signal?: AbortSignal) =>
  request<RunnerServer>(base(runnerServerId), { signal })

export const deleteRunnerServer = (runnerServerId: string) => request<void>(base(runnerServerId), { method: 'DELETE' })
