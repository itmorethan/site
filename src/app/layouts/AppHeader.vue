<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from '@/shared/ui/BrandLogo.vue'
import { AppIcon, BaseButton, IconButton } from '@/shared/ui'
import UserMenu from '@/app/layouts/UserMenu.vue'
import { useSession } from '@/features/auth/useSession'
import { useTheme } from '@/shared/composables/useTheme'
import { homeRoute, roleDisplayLabel, visibleNavItems } from '@/app/navigation'

/**
 * Sticky two-tier app bar (always visible).
 * Tier 1: brand, today, theme, notifications, profile. Tier 2: sections of the current role.
 */
const { person, logout } = useSession()
const { isDark, toggle } = useTheme()
const router = useRouter()
const route = useRoute()

const links = computed(() => visibleNavItems(person.value?.role))
const home = computed(() => homeRoute(person.value?.role))
const today = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })
const todayLabel = today.charAt(0).toUpperCase() + today.slice(1)

const roleLine = computed(() => {
  if (!person.value) return ''
  const role = roleDisplayLabel[person.value.role]
  return person.value.company ? `${role} · ${person.value.company.name}` : role
})

async function signOut() {
  await logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <header class="appbar">
    <div class="appbar__row appbar__top">
      <RouterLink class="brand" :to="home">
        <span class="brand__mark"><BrandLogo :size="22" /></span>
        <span class="brand__name">IT's MOre than TEAM</span>
      </RouterLink>

      <div class="appbar__end">
        <span class="appbar__today">{{ todayLabel }}</span>
        <span class="appbar__divider" aria-hidden="true" />
        <IconButton
          :icon="isDark ? 'sun' : 'moon'"
          :label="isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
          @click="toggle"
        />
        <template v-if="person">
          <IconButton icon="bell" label="Уведомления" :to="{ name: 'coming-soon', params: { section: 'notifications' } }" />
          <span class="appbar__divider" aria-hidden="true" />
          <UserMenu :name="person.name" :role-line="roleLine" @logout="signOut" />
        </template>
        <template v-else>
          <span class="appbar__divider" aria-hidden="true" />
          <BaseButton v-if="route.name !== 'register'" variant="tertiary" :to="{ name: 'register' }">Регистрация</BaseButton>
          <BaseButton v-if="route.name !== 'login'" variant="primary" icon="login" :to="{ name: 'login' }">Войти</BaseButton>
        </template>
      </div>
    </div>

    <hr class="appbar__sep" />

    <nav class="appbar__row appbar__tabs" aria-label="Разделы">
      <RouterLink
        v-for="item in links"
        :key="item.label"
        v-slot="{ href, navigate, isActive }"
        :to="item.to"
        custom
      >
        <a
          :href="href"
          class="navtab"
          :aria-current="isActive ? 'page' : undefined"
          @click="navigate"
        >
          <AppIcon :name="item.icon" />
          {{ item.label }}
          <span v-if="item.stub" class="navtab__soon">скоро</span>
        </a>
      </RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.appbar {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.appbar__row {
  max-width: var(--content-max);
  margin: 0 auto;
  padding: 0 var(--page-padding);
  display: flex;
  align-items: center;
}

.appbar__top {
  height: var(--appbar-height);
  gap: var(--space-l);
}

.appbar__sep {
  height: 1px;
  margin: 0;
  border: 0;
  background: var(--color-border);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--color-text);
  font: var(--font-weight-bold) var(--font-size-l) / var(--line-height-xs) var(--font-display);
  white-space: nowrap;
  text-decoration: none;
}

.brand:hover {
  text-decoration: none;
}

.brand__mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-brand);
  background: var(--color-brand);
  color: var(--color-on-brand);
}

.appbar__end {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.appbar__today {
  font-size: var(--font-size-s);
  line-height: var(--line-height-xs);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.appbar__divider {
  width: 1px;
  height: 28px;
  margin: 0 var(--space-xs);
  background: var(--color-border);
}

.appbar__tabs {
  height: var(--tabsbar-height);
  gap: var(--space-xs);
  overflow-x: auto;
  scrollbar-width: none;
}

.navtab {
  display: inline-flex;
  align-items: center;
  gap: var(--space-s);
  flex: none;
  height: 36px;
  padding: 0 var(--space-sm);
  border-radius: var(--radius-m);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.navtab :deep(svg) {
  color: var(--color-icon);
}

.navtab:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
  text-decoration: none;
}

.navtab[aria-current='page'] {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.navtab[aria-current='page'] :deep(svg) {
  color: var(--color-primary-text);
}

.navtab__soon {
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-hover);
  color: var(--color-text-muted);
  font-size: var(--font-size-2xs);
  line-height: 18px;
  font-weight: var(--font-weight-semibold);
}

@media (max-width: 1100px) {
  .appbar__today,
  .appbar__today + .appbar__divider {
    display: none;
  }
}

@media (max-width: 720px) {
  .appbar__row {
    padding: 0 var(--space-m);
  }

  .brand__name {
    display: none;
  }
}
</style>
