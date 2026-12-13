import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as contestsApi from '@/api/contests'
import * as tasksApi from '@/api/tasks'

export const contestKeys = {
  all: ['contests'] as const,
  list: (filter: contestsApi.ContestFilter) => ['contests', 'list', filter] as const,
  detail: (id: string) => ['contests', id] as const,
  tasks: (id: string) => ['contests', id, 'tasks'] as const,
  task: (id: string) => ['tasks', id] as const,
  taskTests: (id: string) => ['tasks', id, 'tests'] as const,
}

export function useContests(filter: MaybeRefOrGetter<contestsApi.ContestFilter>) {
  return useQuery({
    queryKey: computed(() => contestKeys.list(toValue(filter))),
    queryFn: ({ signal }) => contestsApi.getContests(toValue(filter), signal),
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

export function useContestTasks(contestId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => contestKeys.tasks(toValue(contestId))),
    queryFn: ({ signal }) => contestsApi.getContestTasks(toValue(contestId), signal),
    enabled: computed(() => Boolean(toValue(contestId))),
    staleTime: 60_000,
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

export function useTaskTests(taskId: MaybeRefOrGetter<string | null>) {
  return useQuery({
    queryKey: computed(() => contestKeys.taskTests(toValue(taskId) ?? '')),
    queryFn: ({ signal }) => tasksApi.getTaskTests(toValue(taskId)!, signal),
    enabled: computed(() => Boolean(toValue(taskId))),
    staleTime: 60_000,
  })
}
