import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as contestsApi from '@/api/contests'
import * as tasksApi from '@/api/tasks'

export const contestKeys = {
  all: ['contests'] as const,
  list: (filter: contestsApi.ContestFilter) => ['contests', 'list', filter] as const,
  detail: (id: string) => ['contests', id] as const,
  tasks: (id: string) => ['contests', id, 'tasks'] as const,
  attempts: (id: string, personId?: string) => ['contests', id, 'attempts', personId ?? ''] as const,
  task: (id: string) => ['tasks', id] as const,
  taskTests: (id: string) => ['tasks', id, 'tests'] as const,
}

export function useContests(filter: MaybeRefOrGetter<contestsApi.ContestFilter>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => contestKeys.list(toValue(filter))),
    queryFn: ({ signal }) => contestsApi.getContests(toValue(filter), signal),
    enabled: computed(() => Boolean(toValue(enabled))),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useContest(contestId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => contestKeys.detail(toValue(contestId))),
    queryFn: ({ signal }) => contestsApi.getContest(toValue(contestId), signal),
    enabled: computed(() => Boolean(toValue(contestId))),
    staleTime: 30_000,
  })
}

export function useContestTasks(
  contestId: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  return useQuery({
    queryKey: computed(() => contestKeys.tasks(toValue(contestId))),
    queryFn: ({ signal }) => contestsApi.getContestTasks(toValue(contestId), signal),
    enabled: computed(() => Boolean(toValue(contestId)) && Boolean(toValue(enabled))),
    staleTime: 60_000,
  })
}

export function useContestAttempts(
  contestId: MaybeRefOrGetter<string>,
  personId?: MaybeRefOrGetter<string | undefined>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  return useQuery({
    queryKey: computed(() => contestKeys.attempts(toValue(contestId), toValue(personId))),
    queryFn: ({ signal }) => contestsApi.getContestAttempts(toValue(contestId), toValue(personId), signal),
    enabled: computed(() => Boolean(toValue(contestId)) && Boolean(toValue(enabled))),
    staleTime: 10_000,
  })
}

export function useStartContestAttempt(contestId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => contestsApi.startContestAttempt(toValue(contestId)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['contests', toValue(contestId), 'attempts'] })
      void queryClient.invalidateQueries({ queryKey: contestKeys.tasks(toValue(contestId)) })
    },
  })
}

export function useFinishContestAttempt(contestId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (attemptId: string) => contestsApi.finishContestAttempt(toValue(contestId), attemptId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['contests', toValue(contestId), 'attempts'] })
    },
  })
}

export function useTaskDetail(taskId: MaybeRefOrGetter<string | null>) {
  return useQuery({
    queryKey: computed(() => contestKeys.task(toValue(taskId) ?? '')),
    queryFn: ({ signal }) => tasksApi.getTask(toValue(taskId)!, signal),
    enabled: computed(() => Boolean(toValue(taskId))),
    staleTime: 60_000,
  })
}

export function useTaskTests(
  taskId: MaybeRefOrGetter<string | null>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  return useQuery({
    queryKey: computed(() => contestKeys.taskTests(toValue(taskId) ?? '')),
    queryFn: ({ signal }) => tasksApi.getTaskTests(toValue(taskId)!, signal),
    enabled: computed(() => Boolean(toValue(taskId)) && Boolean(toValue(enabled))),
    staleTime: 60_000,
  })
}

export function useCreateContest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: contestsApi.ContestPayload) => contestsApi.createContest(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(contestKeys.detail(created.id), created)
      void queryClient.invalidateQueries({ queryKey: contestKeys.all })
    },
  })
}

export function useUpdateContest(contestId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: contestsApi.ContestPayload) => contestsApi.updateContest(toValue(contestId), payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(contestKeys.detail(updated.id), updated)
      void queryClient.invalidateQueries({ queryKey: contestKeys.all })
    },
  })
}

export function useDeleteContest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (contestId: string) => contestsApi.deleteContest(contestId),
    onSuccess: (_data, contestId) => {
      queryClient.removeQueries({ queryKey: contestKeys.detail(contestId) })
      void queryClient.invalidateQueries({ queryKey: contestKeys.all })
    },
  })
}

export function useAddTaskToContest(contestId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, maxAttempts }: { taskId: string; maxAttempts: number }) =>
      contestsApi.addTaskToContest(toValue(contestId), taskId, maxAttempts),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: contestKeys.tasks(toValue(contestId)) })
    },
  })
}

export function useRemoveTaskFromContest(contestId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (taskId: string) => contestsApi.removeTaskFromContest(toValue(contestId), taskId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: contestKeys.tasks(toValue(contestId)) })
    },
  })
}
