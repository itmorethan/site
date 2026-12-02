<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useSession } from '@/composables/useSession'
import { useTheme } from '@/composables/useTheme'

const { person, logout } = useSession()
const { isDark, toggle } = useTheme()
const router = useRouter()

async function signOut() {
  await logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <header class="header">
    <RouterLink class="brand" :to="{ name: 'interviews' }">ITMO're than team</RouterLink>
    <div class="row">
      <span v-if="person" class="muted">{{ person.name }} · {{ person.role }}</span>
      <button class="btn" type="button" :title="isDark ? 'Светлая тема' : 'Тёмная тема'" @click="toggle">
        {{ isDark ? '☀' : '☾' }}
      </button>
      <button v-if="person" class="btn" type="button" @click="signOut">Выйти</button>
    </div>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-s) var(--space-m);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.brand {
  font-weight: 600;
  text-decoration: none;
}
</style>
