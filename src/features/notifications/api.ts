import { request } from '@/shared/api/http'
import type { Page } from '@/shared/api/types'
import type { Notification, NotificationFilter, UnreadCount } from '@/features/notifications/types'

export const NOTIFICATIONS_STREAM_URL = '/api/notifications/stream'

export const listNotifications = (filter: NotificationFilter = {}, signal?: AbortSignal) =>
  request<Page<Notification>>('/api/notifications', {
    query: { page: filter.page, size: filter.size },
    signal,
  })

export const getUnreadNotificationCount = (signal?: AbortSignal) =>
  request<UnreadCount>('/api/notifications/unread-count', { signal })

export const markNotificationAsRead = (notificationId: string) =>
  request<void>(`/api/notifications/${encodeURIComponent(notificationId)}/read`, { method: 'PATCH' })

export const markAllNotificationsAsRead = () =>
  request<void>('/api/notifications/read-all', { method: 'POST' })
