<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/shared/api/http'
import BrandLogo from '@/shared/ui/BrandLogo.vue'
import { BaseButton, BaseCard, BaseInput } from '@/shared/ui'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import { useSession } from '@/features/auth/useSession'
import { homeRoute } from '@/app/navigation'
import { getErrorMessage } from '@/shared/utils/errors'

const { person, register } = useSession()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const touched = ref(false)
const error = ref<string | null>(null)
const formErrors = useFormErrors()
const serverFieldErrors = formErrors.errors
const loading = ref(false)

const nameError = computed(() => {
  const value = name.value.trim()
  if (!value) return 'Введите имя'
  if (value.length > 100) return 'Имя не должно превышать 100 символов'
  return serverFieldErrors.value.name ?? null
})

const emailError = computed(() => {
  const value = email.value.trim()
  if (!value.includes('@')) return 'Введите корректный адрес электронной почты'
  if (value.length > 255) return 'Почта не должна превышать 255 символов'
  return serverFieldErrors.value.email ?? null
})

const passwordError = computed(() => {
  if (password.value.length < 8) return 'Пароль должен содержать минимум 8 символов'
  if (password.value.length > 72) return 'Пароль не должен превышать 72 символа'
  return serverFieldErrors.value.password ?? null
})

const confirmError = computed(() => (confirmPassword.value === password.value ? null : 'Пароли не совпадают'))

async function submit() {
  touched.value = true
  formErrors.clear()
  error.value = null
  if (nameError.value || emailError.value || passwordError.value || confirmError.value) return

  loading.value = true
  try {
    await register(name.value.trim(), email.value.trim(), password.value)
    await router.replace(homeRoute(person.value?.role))
  } catch (e) {
    formErrors.applyApiError(e)
    error.value =
      e instanceof ApiError && e.status === 409
        ? 'Пользователь с такой почтой уже существует'
        : getErrorMessage(e, 'Не удалось зарегистрироваться')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page">
    <BaseCard class="register" padding="lg">
      <div class="register__brand">
        <span class="register__logo">
          <BrandLogo :size="22" />
        </span>
        <div>
          <div class="muted">IT's MOre than TEAM</div>
          <h1>Регистрация кандидата</h1>
        </div>
      </div>

      <form class="stack" novalidate @submit.prevent="submit">
        <BaseInput
          v-model="name"
          label="Имя и фамилия"
          placeholder="Иван Иванов"
          autocomplete="name"
          :error="touched ? nameError : null"
          required
        />

        <BaseInput
          v-model="email"
          label="Электронная почта"
          type="email"
          placeholder="name@example.com"
          autocomplete="email"
          :error="touched ? emailError : null"
          required
        />

        <BaseInput
          v-model="password"
          label="Пароль"
          type="password"
          placeholder="Минимум 8 символов"
          autocomplete="new-password"
          :error="touched ? passwordError : null"
          required
        />

        <BaseInput
          v-model="confirmPassword"
          label="Повторите пароль"
          type="password"
          placeholder="Повторите пароль"
          autocomplete="new-password"
          :error="touched ? confirmError : null"
          required
        />

        <p v-if="error" class="field-error">{{ error }}</p>

        <BaseButton variant="primary" type="submit" :loading="loading" block>Создать аккаунт</BaseButton>
      </form>

      <p class="muted register__footer">
        Уже есть аккаунт?
        <RouterLink :to="{ name: 'login' }">Войти</RouterLink>
      </p>
    </BaseCard>
  </div>
</template>

<style scoped>
.register {
  max-width: 440px;
  margin: 6vh auto 0;
}

.register__brand {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  margin-bottom: var(--space-l);
}

.register__brand h1 {
  margin: 0;
  font-size: var(--font-size-l);
}

.register__logo {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-brand);
  background: var(--color-brand);
  color: var(--color-on-brand);
  font-weight: 800;
  font-size: 16px;
  letter-spacing: -0.04em;
}

.register__footer {
  margin: var(--space-m) 0 0;
  text-align: center;
}
</style>
