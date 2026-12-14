<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import BrandLogo from '@/shared/ui/BrandLogo.vue'
import { useSession } from '@/features/auth/useSession'
import { useTheme } from '@/shared/composables/useTheme'
import { homeRoute, roleDisplayLabel, visibleNavItems } from '@/app/navigation'

const { person, logout } = useSession()
const { isDark, toggle } = useTheme()
const router = useRouter()

const links = computed(() => visibleNavItems(person.value?.role))
const home = computed(() => homeRoute(person.value?.role))

async function signOut() {
  await logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <header class="header">
    <div class="header__inner">
      <div class="header__left">
        <RouterLink class="brand" :to="home">
          <span class="brand__badge" aria-hidden="true">
            <BrandLogo :size="22" />
          </span>
          <span class="brand__name">IT's MOre than TEAM</span>
        </RouterLink>

        <nav v-if="links.length" class="nav" aria-label="Основная навигация">
          <RouterLink v-for="item in links" :key="item.label" class="nav__link" :to="item.to">
            {{ item.label }}
          </RouterLink>
        </nav>
      </div>

      <div class="header__right">
        <button
          class="header-btn header-btn--icon"
          type="button"
          :title="isDark ? 'Светлая тема' : 'Тёмная тема'"
          :aria-label="isDark ? 'Светлая тема' : 'Тёмная тема'"
          @click="toggle"
        >
          {{ isDark ? '☀' : '☾' }}
        </button>

        <template v-if="person">
          <RouterLink class="user-info" :to="{ name: 'profile' }" title="Открыть профиль">
            <span class="user-info__name">{{ person.name }}</span>
            <span class="user-info__role">{{ roleDisplayLabel[person.role] }}</span>
          </RouterLink>
          <button class="header-btn" type="button" @click="signOut">Выйти</button>
        </template>

        <template v-else>
          <RouterLink class="header-btn" :to="{ name: 'register' }">Регистрация</RouterLink>
          <RouterLink class="header-btn header-btn--primary" :to="{ name: 'login' }">Войти</RouterLink>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  background: var(--color-header-bg);
  color: var(--color-header-text);
  border-bottom: 1px solid var(--color-header-border);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header__inner {
  max-width: 1500px;
  margin: 0 auto;
  min-height: 60px;
  padding: var(--space-s) var(--space-m);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.header__left,
.header__right {
  display: flex;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--color-header-text);
  font-weight: 700;
  text-decoration: none;
}

.brand:hover {
  text-decoration: none;
  opacity: 0.92;
}

.brand__badge {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--color-brand);
  color: var(--color-on-brand);
  font-weight: 800;
  font-size: 16px;
  letter-spacing: -0.04em;
}

.brand__name {
  font-size: var(--font-size-m);
  letter-spacing: -0.01em;
}

.nav {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

.nav__link {
  color: var(--color-header-muted);
  font-size: var(--font-size-s);
  font-weight: 500;
  padding: 6px 12px;
  border-radius: var(--radius-s);
  text-decoration: none;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.nav__link:hover {
  color: var(--color-header-text);
  background: var(--color-header-surface);
  text-decoration: none;
}

/* noinspection CssUnusedSymbol */
.nav__link.router-link-active {
  color: var(--color-header-text);
  background: var(--color-header-surface);
}

.user-info {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
  padding: 5px 10px;
  border-radius: var(--radius-s);
  text-decoration: none;
  transition: background-color 0.15s ease;
}

/* noinspection CssUnusedSymbol */
.user-info:hover,
.user-info.router-link-active {
  background: var(--color-header-surface);
  text-decoration: none;
}

.user-info__name {
  color: var(--color-header-text);
  font-weight: 500;
}

.user-info__role {
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--color-header-surface);
  color: var(--color-header-muted);
  font-size: var(--font-size-xs);
  font-weight: 600;
}

.header-btn {
  font: inherit;
  font-size: var(--font-size-s);
  font-weight: 500;
  min-height: 34px;
  padding: 0 12px;
  border-radius: var(--radius-s);
  border: 1px solid var(--color-header-border);
  background: transparent;
  color: var(--color-header-text);
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.header-btn:hover {
  background: var(--color-header-surface);
  text-decoration: none;
}

.header-btn--icon {
  min-width: 34px;
  padding: 0;
}

.header-btn--primary {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-on-primary);
}

.header-btn--primary:hover {
  background: var(--color-primary-hover);
  border-color: var(--color-primary-hover);
}
</style>
