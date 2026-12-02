<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { useSession } from '@/composables/useSession'

const { login } = useSession()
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
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/interviews'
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
    <form class="card login" novalidate @submit.prevent="submit">
      <h1>Вход</h1>
      <label class="field">
        <span>Почта</span>
        <input v-model="email" class="input" :class="{ invalid: touched && emailError }" type="email" autocomplete="username" />
        <span v-if="touched && emailError" class="field-error">{{ emailError }}</span>
      </label>
      <label class="field">
        <span>Пароль</span>
        <input
          v-model="password"
          class="input"
          :class="{ invalid: touched && passwordError }"
          type="password"
          autocomplete="current-password"
        />
        <span v-if="touched && passwordError" class="field-error">{{ passwordError }}</span>
      </label>
      <p v-if="error" class="field-error">{{ error }}</p>
      <button class="btn btn-primary" type="submit" :disabled="loading">Войти</button>
      <p class="muted">Демо: lead@demo.local, candidate@demo.local, dev@demo.local, hr@demo.local — пароль «password».</p>
    </form>
  </div>
</template>

<style scoped>
.login {
  max-width: 380px;
  margin: 10vh auto 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}
</style>
