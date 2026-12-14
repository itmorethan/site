<script setup lang="ts">
import { BaseButton } from '@/shared/ui'
import { useNotifications, type NotificationKind } from '@/shared/composables/useNotifications'

const { notifications, dismiss } = useNotifications()

const icons: Record<NotificationKind, string> = { info: 'ℹ', warning: '⚠', danger: '⛔', success: '✔' }
</script>

<template>
  <div v-if="notifications.length" class="banners">
    <div v-for="banner in notifications" :key="banner.id" class="banner" :data-kind="banner.kind" role="status">
      <span class="banner__icon" aria-hidden="true">{{ icons[banner.kind] }}</span>
      <span class="banner__text">{{ banner.text }}</span>
      <BaseButton v-if="banner.action" size="sm" variant="secondary" @click="banner.action.run">
        {{ banner.action.label }}
      </BaseButton>
      <button class="banner__close" type="button" title="Скрыть" aria-label="Скрыть" @click="dismiss(banner.id)">
        ✕
      </button>
    </div>
  </div>
</template>

<style scoped>
.banners {
  max-width: 1180px;
  margin: var(--space-m) auto 0;
  padding: 0 var(--space-m);
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.banner {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  padding: 12px var(--space-m);
  border-radius: var(--radius-m);
  border: 1px solid transparent;
}

.banner__icon {
  font-size: var(--font-size-m);
  line-height: 1;
}

.banner__text {
  flex: 1;
  color: var(--color-text);
  font-size: var(--font-size-s);
}

.banner__close {
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
  padding: var(--space-xs);
  border-radius: var(--radius-s);
  line-height: 1;
}

.banner__close:hover {
  background: var(--color-surface);
  color: var(--color-text);
}

.banner[data-kind='info'] {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.banner[data-kind='warning'] {
  background: var(--color-warning-soft);
  border-color: var(--color-warning);
  color: var(--color-warning);
}

.banner[data-kind='danger'] {
  background: var(--color-danger-soft);
  border-color: var(--color-danger);
  color: var(--color-danger);
}

.banner[data-kind='success'] {
  background: var(--color-success-soft);
  border-color: var(--color-success);
  color: var(--color-success);
}
</style>
