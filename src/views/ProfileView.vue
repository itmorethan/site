<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import BannerList from '@/components/BannerList.vue'
import { BaseButton, BaseCard, BaseInput, ConfirmModal, StatusBadge } from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { useChangePassword, useDeleteAccount, useUpdateProfile } from '@/composables/useProfile'
import { useSession } from '@/composables/useSession'
import { roleDisplayLabel } from '@/navigation'

const router = useRouter()
const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const updateProfileMutation = useUpdateProfile()
const changePasswordMutation = useChangePassword()
const deleteAccountMutation = useDeleteAccount()

const name = ref('')
const email = ref('')
const githubUsername = ref('')
const profileTouched = ref(false)
const profileServerErrors = ref<Record<string, string>>({})

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordTouched = ref(false)
const passwordServerErrors = ref<Record<string, string>>({})

const deleteModalOpen = ref(false)

watch(
  person,
  (value) => {
    if (!value) return
    name.value = value.name
    email.value = value.email
    githubUsername.value = value.githubUsername ?? ''
  },
  { immediate: true },
)

const savingProfile = computed(() => updateProfileMutation.isPending.value)
const savingPassword = computed(() => changePasswordMutation.isPending.value)
const deleting = computed(() => deleteAccountMutation.isPending.value)
const showGithubField = computed(() => ['DEVELOPER', 'TEAM_LEAD'].includes(person.value?.role ?? ''))
const canDeleteAccount = computed(() => person.value?.role !== 'ADMIN')

const nameError = computed(() => {
  const value = name.value.trim()
  if (!value) return 'Введите имя'
  if (value.length > 100) return 'Имя не должно превышать 100 символов'
  return profileServerErrors.value.name ?? null
})

const emailError = computed(() => {
  const value = email.value.trim()
  if (!value.includes('@')) return 'Введите корректный адрес электронной почты'
  return profileServerErrors.value.email ?? null
})

const githubError = computed(() => {
  if (githubUsername.value.trim().length > 100) return 'Логин GitHub не должен превышать 100 символов'
  return profileServerErrors.value.githubUsername ?? null
})

const currentPasswordError = computed(() => {
  if (!currentPassword.value) return 'Введите текущий пароль'
  return passwordServerErrors.value.currentPassword ?? null
})

const newPasswordError = computed(() => {
  if (newPassword.value.length < 8) return 'Новый пароль должен содержать минимум 8 символов'
  if (newPassword.value.length > 72) return 'Пароль не должен превышать 72 символа'
  return passwordServerErrors.value.newPassword ?? null
})

const confirmPasswordError = computed(() =>
  confirmPassword.value === newPassword.value ? null : 'Пароли не совпадают',
)

async function saveProfile() {
  profileTouched.value = true
  profileServerErrors.value = {}
  if (nameError.value || emailError.value || githubError.value) return

  try {
    await updateProfileMutation.mutateAsync({
      name: name.value.trim(),
      email: email.value.trim(),
      githubUsername: showGithubField.value ? githubUsername.value.trim() || null : person.value?.githubUsername ?? null,
    })
    show('success', 'Профиль обновлён')
  } catch (e) {
    if (e instanceof ApiError) {
      const mapped: Record<string, string> = {}
      for (const item of e.fieldErrors) mapped[item.field] = item.message
      profileServerErrors.value = mapped
      show('danger', e.message)
    } else {
      show('danger', 'Не удалось сохранить профиль')
    }
  }
}

async function savePassword() {
  passwordTouched.value = true
  passwordServerErrors.value = {}
  if (currentPasswordError.value || newPasswordError.value || confirmPasswordError.value) return

  try {
    await changePasswordMutation.mutateAsync({
      currentPassword: currentPassword.value,
      newPassword: newPassword.value,
    })
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    passwordTouched.value = false
    show('success', 'Пароль успешно изменён')
  } catch (e) {
    if (e instanceof ApiError) {
      const mapped: Record<string, string> = {}
      for (const item of e.fieldErrors) mapped[item.field] = item.message
      passwordServerErrors.value = mapped
      show('danger', e.message)
    } else {
      show('danger', 'Не удалось изменить пароль')
    }
  }
}

async function confirmDelete() {
  try {
    await deleteAccountMutation.mutateAsync()
    deleteModalOpen.value = false
    await router.replace({ name: 'login' })
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить аккаунт')
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1>Профиль</h1>
        <div v-if="person" class="row profile-meta">
          <StatusBadge tone="info" :label="roleDisplayLabel[person.role]" />
          <span v-if="person.company" class="muted">Компания: {{ person.company.name }}</span>
          <span v-if="person.team" class="muted">Команда: {{ person.team.name }}</span>
        </div>
      </div>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <div class="profile-grid">
      <BaseCard>
        <h2>Личные данные</h2>
        <form class="stack" novalidate @submit.prevent="saveProfile">
          <BaseInput
            v-model="name"
            label="Имя и фамилия"
            autocomplete="name"
            :error="profileTouched ? nameError : null"
            required
          />
          <BaseInput
            v-model="email"
            label="Электронная почта"
            type="email"
            autocomplete="email"
            :error="profileTouched ? emailError : null"
            required
          />
          <BaseInput
            v-if="showGithubField"
            v-model="githubUsername"
            label="Логин GitHub"
            placeholder="octocat"
            hint="Используется для сбора статистики продуктивности"
            :error="profileTouched ? githubError : null"
          />
          <div class="row">
            <BaseButton variant="primary" type="submit" :loading="savingProfile">Сохранить</BaseButton>
          </div>
        </form>
      </BaseCard>

      <div class="stack">
        <BaseCard>
          <h2>Смена пароля</h2>
          <form class="stack" novalidate @submit.prevent="savePassword">
            <BaseInput
              v-model="currentPassword"
              label="Текущий пароль"
              type="password"
              autocomplete="current-password"
              :error="passwordTouched ? currentPasswordError : null"
              required
            />
            <BaseInput
              v-model="newPassword"
              label="Новый пароль"
              type="password"
              placeholder="Минимум 8 символов"
              autocomplete="new-password"
              :error="passwordTouched ? newPasswordError : null"
              required
            />
            <BaseInput
              v-model="confirmPassword"
              label="Повторите новый пароль"
              type="password"
              autocomplete="new-password"
              :error="passwordTouched ? confirmPasswordError : null"
              required
            />
            <div class="row">
              <BaseButton variant="secondary" type="submit" :loading="savingPassword">Изменить пароль</BaseButton>
            </div>
          </form>
        </BaseCard>

        <BaseCard v-if="canDeleteAccount" class="danger-card">
          <h2>Удаление аккаунта</h2>
          <p class="secondary">
            Это действие необратимо: учётная запись будет удалена, а текущая сессия завершена.
          </p>
          <div class="row">
            <BaseButton variant="danger" @click="deleteModalOpen = true">Удалить аккаунт</BaseButton>
          </div>
        </BaseCard>
      </div>
    </div>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить аккаунт?"
      message="Вы уверены, что хотите навсегда удалить свой аккаунт? Отменить это действие будет невозможно."
      confirm-label="Удалить навсегда"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.profile-meta {
  margin-top: var(--space-s);
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-l);
  align-items: start;
}

.danger-card {
  border-color: var(--color-danger-soft);
}

@media (max-width: 820px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
