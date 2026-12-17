import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import * as clusterApi from '@/features/cluster/api'
import { clusterKeys } from '@/app/queryKeys'

export { clusterKeys }

export function useRunnerServers() {
  return useQuery({
    queryKey: clusterKeys.runnerServers,
    queryFn: ({ signal }) => clusterApi.getRunnerServers(signal),
  })
}

export function useDeleteRunnerServer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (runnerServerId: string) => clusterApi.deleteRunnerServer(runnerServerId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: clusterKeys.runnerServers }),
  })
}
