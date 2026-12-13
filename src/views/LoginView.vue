<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import BrandLogo from '@/components/BrandLogo.vue'
import { BaseButton, BaseCard, BaseInput } from '@/components/ui'
import { useSession } from '@/composables/useSession'
import { homeRoute } from '@/navigation'

const { person, login } = useSession()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const touched = ref(false)
const error = ref<string | null>(null)
const loading = ref(false)

const emailError = computed(() => (email.value.includes('@') ? null : 'Введите адрес электронной почты'))
const passwordError = computed(() => (password.value ? null : 'Введите пароль'))

async function submit() {
  touched.value = true
  if (emailError.value || passwordError.value) return
  loading.value = true
  error.value = null
  try {
    await login(email.value.trim(), password.value)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : homeRoute(person.value?.role)
    await router.replace(redirect)
  } catch (e) {
    error.value = e instanceof ApiError && e.status === 401 ? 'Неверная почта или пароль' : 'Не удалось войти'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page">
    <BaseCard class="login" padding="lg">
      <div class="login__brand">
        <span class="login__logo">
          <BrandLogo :size="22" />
        </span>
        <div>
          <div class="muted">IT's MOre than TEAM</div>
          <h1>Вход в аккаунт</h1>
        </div>
      </div>

      <form class="stack" novalidate @submit.prevent="submit">
        <BaseInput
          v-model="email"
          label="Электронная почта"
          type="email"
          placeholder="name@example.com"
          autocomplete="username"
          :error="touched ? emailError : null"
          required
        />

        <BaseInput
          v-model="password"
          label="Пароль"
          type="password"
          placeholder="Введите пароль"
          autocomplete="current-password"
          :error="touched ? passwordError : null"
          required
        />

        <p v-if="error" class="field-error">{{ error }}</p>

        <BaseButton variant="primary" type="submit" :loading="loading" block>Войти</BaseButton>
      </form>

      <p class="muted login__footer">
        Нет аккаунта?
        <RouterLink :to="{ name: 'register' }">Зарегистрироваться</RouterLink>
      </p>

      <p class="muted login__demo">Демо: lead@demo.local, candidate@demo.local, dev@demo.local, hr@demo.local — пароль «password».</p>
    </BaseCard>
  </div>
</template>

<style scoped>
.login {
  max-width: 420px;
  margin: 8vh auto 0;
}

.login__brand {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  margin-bottom: var(--space-l);
}

.login__brand h1 {
  margin: 0;
  font-size: var(--font-size-l);
}

.login__logo {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--color-brand);
  color: var(--color-on-primary);
  font-weight: 800;
  font-size: 16px;
  letter-spacing: -0.04em;
}

.login__footer {
  margin: var(--space-m) 0 0;
  text-align: center;
}

.login__demo {
  margin: var(--space-s) 0 0;
}
</style>
