<script setup lang="ts">
import { computed, ref } from 'vue'
import { useChangePassword } from '@/features/profile/queries'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput } from '@/shared/ui'

const { show, notifyError } = useNotifications()
const changePasswordMutation = useChangePassword()

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const touched = ref(false)
const formErrors = useFormErrors()

const saving = computed(() => changePasswordMutation.isPending.value)

const currentPasswordError = computed(() => {
  if (!currentPassword.value) return 'Введите текущий пароль'
  return formErrors.errors.value.currentPassword ?? null
})

const newPasswordError = computed(() => {
  if (newPassword.value.length < 8) return 'Новый пароль должен содержать минимум 8 символов'
  if (newPassword.value.length > 72) return 'Пароль не должен превышать 72 символа'
  return formErrors.errors.value.newPassword ?? null
})

const confirmPasswordError = computed(() =>
  confirmPassword.value === newPassword.value ? null : 'Пароли не совпадают',
)

async function savePassword() {
  touched.value = true
  formErrors.clear()
  if (currentPasswordError.value || newPasswordError.value || confirmPasswordError.value) return

  try {
    await changePasswordMutation.mutateAsync({
      currentPassword: currentPassword.value,
      newPassword: newPassword.value,
    })
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    touched.value = false
    show('success', 'Пароль успешно изменён')
  } catch (e) {
    formErrors.applyApiError(e)
    notifyError(e, 'Не удалось изменить пароль')
  }
}
</script>

<template>
  <BaseCard>
    <h2>Смена пароля</h2>
    <form class="stack" novalidate @submit.prevent="savePassword">
      <BaseInput
        v-model="currentPassword"
        label="Текущий пароль"
        type="password"
        autocomplete="current-password"
        :error="touched ? currentPasswordError : null"
        required
      />
      <BaseInput
        v-model="newPassword"
        label="Новый пароль"
        type="password"
        placeholder="Минимум 8 символов"
        autocomplete="new-password"
        :error="touched ? newPasswordError : null"
        required
      />
      <BaseInput
        v-model="confirmPassword"
        label="Повторите новый пароль"
        type="password"
        autocomplete="new-password"
        :error="touched ? confirmPasswordError : null"
        required
      />
      <div class="row">
        <BaseButton variant="secondary" type="submit" :loading="saving">Изменить пароль</BaseButton>
      </div>
    </form>
  </BaseCard>
</template>
