<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { AppIcon, BaseButton, BaseCard, EmptyState, IconButton, PageHeader, PaginationBar } from '@/shared/ui'
import {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotificationsList,
  useUnreadNotificationCount,
} from '@/features/notifications/queries'
import {
  notificationTypeIcon,
  notificationTypeTone,
  type Notification,
} from '@/features/notifications/types'
import { formatDateTime } from '@/shared/utils/format'
import { useNotifications } from '@/shared/composables/useNotifications'
import { ApiError } from '@/shared/api/http'

const PAGE_SIZE = 20

const router = useRouter()
const { show, notifyError } = useNotifications()

const page = ref(0)

const listQuery = useNotificationsList(() => ({ page: page.value, size: PAGE_SIZE }))
const unreadQuery = useUnreadNotificationCount()
const markReadMutation = useMarkNotificationAsRead()
const markAllReadMutation = useMarkAllNotificationsAsRead()

const items = computed(() => listQuery.data.value?.content ?? [])
const totalPages = computed(() => listQuery.data.value?.totalPages ?? 0)
const totalElements = computed(() => listQuery.data.value?.totalElements ?? 0)
const unreadCount = computed(() => unreadQuery.data.value?.count ?? 0)

const subtitle = computed(() => {
  if (unreadQuery.isPending.value) return 'События по вашим откликам, интервью, командам и вакансиям.'
  return unreadCount.value > 0
    ? `Непрочитанных уведомлений: ${unreadCount.value}`
    : 'Все уведомления прочитаны.'
})

const errorMessage = computed(() => {
  const err = listQuery.error.value
  if (!err) return null
  return err instanceof ApiError ? err.message : 'Не удалось загрузить уведомления'
})

async function openNotification(item: Notification) {
  if (!item.isRead) {
    void markReadMutation.mutateAsync(item.id).catch(() => {})
  }
  if (item.link) {
    await router.push(item.link)
  }
}

async function markAsRead(item: Notification) {
  if (item.isRead) return
  try {
    await markReadMutation.mutateAsync(item.id)
  } catch (e) {
    notifyError(e, 'Не удалось отметить уведомление прочитанным')
  }
}

async function markAllAsRead() {
  try {
    await markAllReadMutation.mutateAsync()
    show('success', 'Все уведомления отмечены прочитанными')
  } catch (e) {
    notifyError(e, 'Не удалось отметить уведомления прочитанными')
  }
}
</script>

<template>
  <div class="page">
    <PageHeader title="Уведомления" :subtitle="subtitle">
      <template v-if="unreadCount > 0" #actions>
        <BaseButton
          variant="secondary"
          icon="check"
          :loading="markAllReadMutation.isPending.value"
          @click="markAllAsRead"
        >
          Прочитать все
        </BaseButton>
      </template>
    </PageHeader>

    <EmptyState
      v-if="errorMessage"
      tone="danger"
      title="Не удалось загрузить уведомления"
      :description="errorMessage"
    >
      <template #actions>
        <BaseButton variant="secondary" icon="refresh" @click="listQuery.refetch()">Повторить</BaseButton>
      </template>
    </EmptyState>

    <EmptyState v-else-if="listQuery.isPending.value" title="Загрузка уведомлений…" />

    <EmptyState
      v-else-if="!items.length"
      icon="bell"
      title="Уведомлений пока нет"
      description="Здесь появятся события по вашим откликам, контестам, интервью, командам и вакансиям."
    />

    <template v-else>
      <BaseCard padding="none" class="notifications-card">
        <ul class="notifications-list">
          <li
            v-for="item in items"
            :key="item.id"
            class="notif-row"
            :class="{ 'notif-row--unread': !item.isRead }"
          >
            <button type="button" class="notif-row__main" @click="openNotification(item)">
              <span class="notif-row__icon" :data-tone="notificationTypeTone[item.type]" aria-hidden="true">
                <AppIcon :name="notificationTypeIcon[item.type]" :size="20" />
              </span>
              <span class="notif-row__content">
                <span class="notif-row__head">
                  <span class="notif-row__title">{{ item.title }}</span>
                  <span v-if="!item.isRead" class="notif-row__dot" aria-label="Непрочитанное" />
                </span>
                <span class="notif-row__message">{{ item.message }}</span>
                <span class="notif-row__time">{{ formatDateTime(item.createdAt) }}</span>
              </span>
            </button>

            <div class="notif-row__actions">
              <IconButton
                v-if="!item.isRead"
                icon="check"
                size="sm"
                label="Отметить прочитанным"
                @click="markAsRead(item)"
              />
            </div>
          </li>
        </ul>
      </BaseCard>

      <PaginationBar
        :page="page"
        :total-pages="totalPages"
        :total-elements="totalElements"
        :page-size="PAGE_SIZE"
        noun="уведомлений"
        @update:page="page = $event"
      />
    </template>
  </div>
</template>

<style scoped>
.notifications-card {
  overflow: hidden;
}

.notifications-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.notif-row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  border-bottom: 1px solid var(--color-border);
  transition: background-color var(--duration-fast) var(--ease-out);
}

.notif-row:last-child {
  border-bottom: 0;
}

.notif-row--unread {
  background: var(--color-primary-soft);
}

.notif-row:hover {
  background: var(--color-surface-hover);
}

.notif-row__main {
  display: flex;
  align-items: flex-start;
  gap: var(--space-m);
  flex: 1;
  min-width: 0;
  padding: var(--space-m) var(--space-ml);
  border: 0;
  background: transparent;
  color: var(--color-text);
  text-align: left;
  cursor: pointer;
}

.notif-row__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-m);
  background: var(--color-surface-subtle);
  color: var(--color-icon);
}

.notif-row__icon[data-tone='info'] {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.notif-row__icon[data-tone='success'] {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.notif-row__icon[data-tone='warning'] {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.notif-row__icon[data-tone='danger'] {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.notif-row__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  min-width: 0;
  flex: 1;
}

.notif-row__head {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.notif-row__title {
  font-size: var(--font-size-m);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-s);
  color: var(--color-text);
}

.notif-row__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary);
}

.notif-row__message {
  font-size: var(--font-size-s);
  line-height: var(--line-height-s);
  color: var(--color-text-secondary);
}

.notif-row__time {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.notif-row__actions {
  display: flex;
  align-items: center;
  flex: none;
  padding-right: var(--space-m);
}
</style>
