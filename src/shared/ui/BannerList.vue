<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import BaseButton from './BaseButton.vue'
import IconButton from './IconButton.vue'
import type { IconName } from './icons'
import { useNotifications, type NotificationKind } from '@/shared/composables/useNotifications'

/** Service messages at the top of the work area (SRS: banners above the content, under the header). */
const { notifications, dismiss } = useNotifications()

const icons: Record<NotificationKind, IconName> = {
  info: 'info',
  warning: 'alert',
  danger: 'alertCircle',
  success: 'checkCircle',
}
</script>

<template>
  <div v-if="notifications.length" class="banners" aria-live="polite">
    <div
      v-for="banner in notifications"
      :key="banner.id"
      class="banner"
      :data-kind="banner.kind"
      :role="banner.kind === 'danger' ? 'alert' : 'status'"
    >
      <AppIcon class="banner__icon" :name="icons[banner.kind]" />
      <span class="banner__text">{{ banner.text }}</span>
      <BaseButton v-if="banner.action" size="sm" variant="secondary" @click="banner.action.run">
        {{ banner.action.label }}
      </BaseButton>
      <IconButton icon="x" label="Скрыть" size="sm" @click="dismiss(banner.id)" />
    </div>
  </div>
</template>

<style scoped>
.banners {
  max-width: var(--content-max);
  margin: var(--space-l) auto 0;
  padding: 0 var(--page-padding);
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.banner {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-s) var(--space-s) var(--space-s) var(--space-m);
  border-radius: var(--radius-m);
  font-size: var(--font-size-s);
  line-height: var(--line-height-s);
  color: var(--color-text);
}

.banner__text {
  flex: 1;
}

.banner[data-kind='info'] {
  background: var(--color-primary-soft);
}
.banner[data-kind='info'] .banner__icon {
  color: var(--color-primary-text);
}

.banner[data-kind='warning'] {
  background: var(--color-warning-soft);
}
.banner[data-kind='warning'] .banner__icon {
  color: var(--color-warning);
}

.banner[data-kind='danger'] {
  background: var(--color-danger-soft);
}
.banner[data-kind='danger'] .banner__icon {
  color: var(--color-danger);
}

.banner[data-kind='success'] {
  background: var(--color-success-soft);
}
.banner[data-kind='success'] .banner__icon {
  color: var(--color-success);
}

@media (max-width: 720px) {
  .banners {
    padding: 0 var(--space-m);
  }
}
</style>
