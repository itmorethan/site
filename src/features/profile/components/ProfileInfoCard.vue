<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { can } from '@/app/permissions'
import { useSession } from '@/features/auth/useSession'
import { useUpdateProfile } from '@/features/profile/queries'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput } from '@/shared/ui'

const { person } = useSession()
const { show, notifyError } = useNotifications()
const updateProfileMutation = useUpdateProfile()

const name = ref('')
const email = ref('')
const githubUsername = ref('')
const touched = ref(false)
const formErrors = useFormErrors()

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

const saving = computed(() => updateProfileMutation.isPending.value)
const showGithubField = computed(() => can.editGithubUsername(person.value))

const nameError = computed(() => {
  const value = name.value.trim()
  if (!value) return 'Введите имя'
  if (value.length > 100) return 'Имя не должно превышать 100 символов'
  return formErrors.errors.value.name ?? null
})

const emailError = computed(() => {
  const value = email.value.trim()
  if (!value.includes('@')) return 'Введите корректный адрес электронной почты'
  return formErrors.errors.value.email ?? null
})

const githubError = computed(() => {
  if (githubUsername.value.trim().length > 100) return 'Логин GitHub не должен превышать 100 символов'
  return formErrors.errors.value.githubUsername ?? null
})

async function saveProfile() {
  touched.value = true
  formErrors.clear()
  if (nameError.value || emailError.value || githubError.value) return

  try {
    await updateProfileMutation.mutateAsync({
      name: name.value.trim(),
      email: email.value.trim(),
      githubUsername: showGithubField.value ? githubUsername.value.trim() || null : person.value?.githubUsername ?? null,
    })
    show('success', 'Профиль обновлён')
  } catch (e) {
    formErrors.applyApiError(e)
    notifyError(e, 'Не удалось сохранить профиль')
  }
}
</script>

<template>
  <BaseCard title="Личные данные">
    <form class="stack" novalidate @submit.prevent="saveProfile">
      <dl v-if="person?.company || person?.team" class="facts org-facts">
        <template v-if="person.company">
          <dt>Компания</dt>
          <dd>{{ person.company.name }}</dd>
        </template>
        <template v-if="person.team">
          <dt>Команда</dt>
          <dd>{{ person.team.name }}</dd>
        </template>
      </dl>
      <BaseInput
        v-model="name"
        label="Имя и фамилия"
        autocomplete="name"
        :error="touched ? nameError : null"
        required
      />
      <BaseInput
        v-model="email"
        label="Электронная почта"
        type="email"
        autocomplete="email"
        :error="touched ? emailError : null"
        required
      />
      <BaseInput
        v-if="showGithubField"
        v-model="githubUsername"
        label="Логин GitHub"
        placeholder="octocat"
        hint="Используется для сбора статистики продуктивности"
        :error="touched ? githubError : null"
      />
      <div class="row">
        <BaseButton variant="primary" type="submit" :loading="saving">Сохранить</BaseButton>
      </div>
    </form>
  </BaseCard>
</template>

<style scoped>
.org-facts {
  grid-template-columns: 120px minmax(0, 1fr);
  font-size: var(--font-size-s);
}
</style>
