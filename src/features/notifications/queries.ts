import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import * as api from '@/features/notifications/api'
import type { Notification, NotificationFilter, UnreadCount } from '@/features/notifications/types'
import type { Page } from '@/shared/api/types'
import { notificationKeys } from '@/app/queryKeys'

export { notificationKeys }

export function useNotificationsList(
  filter: MaybeRefOrGetter<NotificationFilter> = {},
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  return useQuery({
    queryKey: computed(() => notificationKeys.list(toValue(filter))),
    queryFn: ({ signal }) => api.listNotifications(toValue(filter), signal),
    enabled: computed(() => toValue(enabled)),
  })
}

export function useUnreadNotificationCount(enabled: MaybeRefOrGetter<boolean> = true) {
  return useQuery({
    queryKey: notificationKeys.unreadCount,
    queryFn: ({ signal }) => api.getUnreadNotificationCount(signal),
    enabled: computed(() => toValue(enabled)),
  })
}

export function useMarkNotificationAsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (notificationId: string) => api.markNotificationAsRead(notificationId),
    onSuccess: (_data, notificationId) => {
      let decremented = false
      queryClient.setQueriesData<Page<Notification>>({ queryKey: ['notifications', 'list'] }, (page) => {
        if (!page) return page
        const target = page.content.find((item) => item.id === notificationId)
        if (!target || target.isRead) return page
        decremented = true
        return {
          ...page,
          content: page.content.map((item) => (item.id === notificationId ? { ...item, isRead: true } : item)),
        }
      })
      if (decremented) {
        queryClient.setQueryData<UnreadCount>(notificationKeys.unreadCount, (prev) =>
          prev ? { count: Math.max(0, prev.count - 1) } : prev,
        )
      }
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}

export function useMarkAllNotificationsAsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.markAllNotificationsAsRead(),
    onSuccess: () => {
      queryClient.setQueriesData<Page<Notification>>({ queryKey: ['notifications', 'list'] }, (page) => {
        if (!page) return page
        return {
          ...page,
          content: page.content.map((item) => (item.isRead ? item : { ...item, isRead: true })),
        }
      })
      queryClient.setQueryData<UnreadCount>(notificationKeys.unreadCount, { count: 0 })
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}
