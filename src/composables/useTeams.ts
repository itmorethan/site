import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import * as api from '@/api/teams'
import type { Role } from '@/api/types'

export const teamKeys = {
  all: ['teams'] as const,
  list: (filter: api.TeamFilter) => ['teams', 'list', filter] as const,
  detail: (id: string) => ['teams', id] as const,
  members: (id: string, role?: Role | '') => ['teams', id, 'members', role ?? ''] as const,
}

export function useTeams(filter: MaybeRefOrGetter<api.TeamFilter>, enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: computed(() => teamKeys.list(toValue(filter))),
    queryFn: ({ signal }) => api.getTeams(toValue(filter), signal),
    enabled: computed(() => Boolean(toValue(enabled))),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useTeam(teamId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => teamKeys.detail(toValue(teamId))),
    queryFn: ({ signal }) => api.getTeam(toValue(teamId), signal),
    enabled: computed(() => Boolean(toValue(teamId))),
    staleTime: 30_000,
  })
}

export function useTeamMembers(
  teamId: MaybeRefOrGetter<string>,
  role?: MaybeRefOrGetter<Role | ''>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  return useQuery({
    queryKey: computed(() => teamKeys.members(toValue(teamId), role ? toValue(role) : '')),
    queryFn: ({ signal }) => api.getTeamMembers(toValue(teamId), role ? toValue(role) : '', signal),
    enabled: computed(() => Boolean(toValue(teamId)) && Boolean(toValue(enabled))),
    staleTime: 30_000,
  })
}

export function useCreateTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: api.TeamPayload) => api.createTeam(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all })
    },
  })
}

export function useUpdateTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, body }: { teamId: string; body: api.TeamPayload }) => api.updateTeam(teamId, body),
    onSuccess: (updated) => {
      queryClient.setQueryData(teamKeys.detail(updated.id), updated)
      void queryClient.invalidateQueries({ queryKey: teamKeys.all })
    },
  })
}

export function useDeleteTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (teamId: string) => api.deleteTeam(teamId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all })
    },
  })
}

export function useAddTeamMember(teamId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (personId: string) => api.addTeamMember(toValue(teamId), personId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['persons'] })
    },
  })
}

export function useRemoveTeamMember(teamId: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (personId: string) => api.removeTeamMember(toValue(teamId), personId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['persons'] })
    },
  })
}
