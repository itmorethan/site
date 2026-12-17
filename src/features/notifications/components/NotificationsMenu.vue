<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useRouter } from 'vue-router'
import { AppIcon, IconButton } from '@/shared/ui'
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

/** Bell icon button in the app bar with an unread badge and dropdown popover of recent notifications. */
const router = useRouter()
const { notifyError } = useNotifications()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const panelId = useId()

const unreadQuery = useUnreadNotificationCount()
const listQuery = useNotificationsList({ page: 0, size: 8 }, open)
const markReadMutation = useMarkNotificationAsRead()
const markAllReadMutation = useMarkAllNotificationsAsRead()

const unreadCount = computed(() => unreadQuery.data.value?.count ?? 0)
const items = computed(() => listQuery.data.value?.content ?? [])
const loading = computed(() => listQuery.isPending.value)

function onDocumentClick(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

watch(open, (isOpen) => {
  if (isOpen) {
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onKeydown)
  } else {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})

async function openNotification(item: Notification) {
  open.value = false
  if (!item.isRead) {
    void markReadMutation.mutateAsync(item.id).catch(() => {})
  }
  if (item.link) {
    await router.push(item.link)
  }
}

async function markAllRead() {
  try {
    await markAllReadMutation.mutateAsync()
  } catch (e) {
    notifyError(e, 'Не удалось отметить уведомления прочитанными')
  }
}
</script>

<template>
  <div ref="root" class="notif-menu">
    <IconButton
      icon="bell"
      label="Уведомления"
      :count="unreadCount || undefined"
      :pressed="open"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="open = !open"
    />

    <Transition name="menu">
      <div
        v-if="open"
        :id="panelId"
        class="panel"
        role="region"
        aria-label="Уведомления"
      >
        <div class="panel__head">
          <div class="panel__title-wrap">
            <span class="panel__title">Уведомления</span>
            <span v-if="unreadCount" class="panel__badge">{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
          </div>
          <button
            v-if="unreadCount > 0"
            type="button"
            class="panel__action"
            :disabled="markAllReadMutation.isPending.value"
            @click="markAllRead"
          >
            Прочитать все
          </button>
        </div>

        <div class="panel__body">
          <p v-if="loading" class="panel__empty">Загрузка…</p>
          <p v-else-if="listQuery.isError.value" class="panel__empty">Не удалось загрузить уведомления</p>
          <p v-else-if="!items.length" class="panel__empty">Уведомлений пока нет</p>

          <ul v-else class="panel__list">
            <li v-for="item in items" :key="item.id">
              <button
                type="button"
                class="notif-item"
                :class="{ 'notif-item--unread': !item.isRead }"
                @click="openNotification(item)"
              >
                <span class="notif-item__icon" :data-tone="notificationTypeTone[item.type]" aria-hidden="true">
                  <AppIcon :name="notificationTypeIcon[item.type]" :size="16" />
                </span>
                <span class="notif-item__body">
                  <span class="notif-item__top">
                    <span class="notif-item__title">{{ item.title }}</span>
                    <span v-if="!item.isRead" class="notif-item__dot" aria-label="Непрочитанное" />
                  </span>
                  <span class="notif-item__message">{{ item.message }}</span>
                  <span class="notif-item__time">{{ formatDateTime(item.createdAt) }}</span>
                </span>
              </button>
            </li>
          </ul>
        </div>

        <div class="panel__foot">
          <RouterLink class="panel__all" :to="{ name: 'notifications' }" @click="open = false">
            Все уведомления
            <AppIcon name="chevronRight" :size="16" />
          </RouterLink>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.notif-menu {
  position: relative;
}

.panel {
  position: absolute;
  top: calc(100% + var(--space-xs));
  right: 0;
  z-index: var(--z-dropdown);
  width: 380px;
  max-width: calc(100vw - var(--space-l));
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-m);
  box-shadow: var(--shadow-dropdown);
  overflow: hidden;
}

.panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-s);
  padding: var(--space-sm) var(--space-m);
  border-bottom: 1px solid var(--color-border);
}

.panel__title-wrap {
  display: inline-flex;
  align-items: center;
  gap: var(--space-s);
}

.panel__title {
  font-family: var(--font-display);
  font-size: var(--font-size-m);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.panel__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
}

.panel__action {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-primary-text);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.panel__action:hover:not(:disabled) {
  text-decoration: underline;
}

.panel__action:disabled {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}

.panel__body {
  max-height: 400px;
  overflow-y: auto;
}

.panel__empty {
  padding: var(--space-xl) var(--space-m);
  text-align: center;
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.panel__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.panel__list li + li {
  border-top: 1px solid var(--color-border);
}

.notif-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  width: 100%;
  padding: var(--space-sm) var(--space-m);
  border: 0;
  background: transparent;
  color: var(--color-text);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-out);
}

.notif-item:hover {
  background: var(--color-surface-hover);
}

.notif-item--unread {
  background: var(--color-primary-soft);
}

.notif-item--unread:hover {
  background: var(--color-surface-hover);
}

.notif-item__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  margin-top: 2px;
  border-radius: var(--radius-m);
  background: var(--color-surface-subtle);
  color: var(--color-icon);
}

.notif-item__icon[data-tone='info'] {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.notif-item__icon[data-tone='success'] {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.notif-item__icon[data-tone='warning'] {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.notif-item__icon[data-tone='danger'] {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.notif-item__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  min-width: 0;
  flex: 1;
}

.notif-item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-s);
}

.notif-item__title {
  font-size: var(--font-size-s);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-xs);
  color: var(--color-text);
}

.notif-item__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary);
}

.notif-item__message {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-secondary);
}

.notif-item__time {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.panel__foot {
  border-top: 1px solid var(--color-border);
}

.panel__all {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  height: 40px;
  color: var(--color-primary-text);
  font-size: var(--font-size-s);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.panel__all:hover {
  background: var(--color-surface-hover);
  text-decoration: none;
}

.menu-enter-active,
.menu-leave-active {
  transition:
    opacity var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
