import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/tasks'

export const taskKeys = {
  all: ['tasks'] as const,
  list: (filter: api.TaskFilter) => ['tasks', 'list', filter] as const,
  detail: (id: string) => ['tasks', id] as const,
  tests: (id: string) => ['tasks', id, 'tests'] as const,
}

export function useTasks(filter: MaybeRefOrGetter<api.TaskFilter>) {
  return useQuery({
    queryKey: computed(() => taskKeys.list(toValue(filter))),
    queryFn: ({ signal }) => api.getTasks(toValue(filter), signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useTask(taskId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => taskKeys.detail(toValue(taskId))),
    queryFn: ({ signal }) => api.getTask(toValue(taskId), signal),
    enabled: computed(() => Boolean(toValue(taskId))),
    staleTime: 30_000,
  })
}

export function useTaskTestsList(taskId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => taskKeys.tests(toValue(taskId))),
    queryFn: ({ signal }) => api.getTaskTests(toValue(taskId), signal),
    enabled: computed(() => Boolean(toValue(taskId))),
    staleTime: 30_000,
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.TaskPayload) => api.createTask(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(taskKeys.detail(created.id), created)
      void queryClient.invalidateQueries({ queryKey: taskKeys.all })
    },
  })
}

export function useUpdateTask(taskId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.TaskPayload) => api.updateTask(toValue(taskId), payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(taskKeys.detail(updated.id), updated)
      void queryClient.invalidateQueries({ queryKey: taskKeys.all })
    },
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (taskId: string) => api.deleteTask(taskId),
    onSuccess: (_data, taskId) => {
      queryClient.removeQueries({ queryKey: taskKeys.detail(taskId) })
      void queryClient.invalidateQueries({ queryKey: taskKeys.all })
    },
  })
}

export function useCreateTaskTest(taskId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.TestCasePayload) => api.createTaskTest(toValue(taskId), payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.tests(toValue(taskId)) })
    },
  })
}

export function useUpdateTaskTest(taskId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ testId, body }: { testId: string; body: api.TestCasePayload }) =>
      api.updateTaskTest(toValue(taskId), testId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.tests(toValue(taskId)) })
    },
  })
}

export function useDeleteTaskTest(taskId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (testId: string) => api.deleteTaskTest(toValue(taskId), testId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.tests(toValue(taskId)) })
    },
  })
}

export function useReplaceTaskTestsZip(taskId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => api.replaceTaskTestsZip(toValue(taskId), file),
    onSuccess: (tests) => {
      queryClient.setQueryData(taskKeys.tests(toValue(taskId)), tests)
    },
  })
}
