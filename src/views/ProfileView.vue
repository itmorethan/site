<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { downloadResume } from '@/api/resumes'
import type { ApplicationForm, ApplicationFormPayload, Resume } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import CandidateFormModal from '@/components/CandidateFormModal.vue'
import { BaseButton, BaseCard, BaseInput, ConfirmModal, SkillTag, StatusBadge } from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { formatFormTitle, useCandidateDocuments } from '@/composables/useCandidateDocuments'
import { useSkills } from '@/composables/useCatalogs'
import { useChangePassword, useDeleteAccount, useUpdateProfile } from '@/composables/useProfile'
import { useSession } from '@/composables/useSession'
import { roleDisplayLabel } from '@/navigation'
import { workFormatLabel } from '@/utils/format'

const MAX_RESUME_BYTES = 5 * 1024 * 1024
const ALLOWED_EXTENSIONS = /\.(pdf|png|jpe?g|docx)$/i

const router = useRouter()
const { person } = useSession()
const { banners, show, dismiss } = useBanners()

const updateProfileMutation = useUpdateProfile()
const changePasswordMutation = useChangePassword()
const deleteAccountMutation = useDeleteAccount()

const isCandidate = computed(() => person.value?.role === 'CANDIDATE')
const skillsQuery = useSkills()
const skills = computed(() => skillsQuery.data.value ?? [])
const skillsById = computed(() => new Map(skills.value.map((s) => [s.id, s])))

const {
  resumes,
  forms,
  loading: loadingDocs,
  uploadResumeMutation,
  updateResumeMutation,
  createFormMutation,
  updateFormMutation,
} = useCandidateDocuments()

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

const formModalOpen = ref(false)
const editingForm = ref<ApplicationForm | null>(null)
const uploadingResume = computed(() => uploadResumeMutation.isPending.value || updateResumeMutation.isPending.value)
const savingForm = computed(() => createFormMutation.isPending.value || updateFormMutation.isPending.value)
const downloadingResumeId = ref<string | null>(null)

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

function validateResumeFile(file: File): string | null {
  if (file.size > MAX_RESUME_BYTES) return 'Размер файла не должен превышать 5 МБ'
  if (!ALLOWED_EXTENSIONS.test(file.name)) return 'Поддерживаются форматы PDF, PNG, JPG, DOCX'
  return null
}

async function onUploadResume(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  const err = validateResumeFile(file)
  if (err) {
    show('warning', err)
    return
  }

  try {
    await uploadResumeMutation.mutateAsync(file)
    show('success', `Резюме «${file.name}» загружено`)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось загрузить резюме')
  }
}

async function onReplaceResume(resumeId: string, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  const err = validateResumeFile(file)
  if (err) {
    show('warning', err)
    return
  }

  try {
    await updateResumeMutation.mutateAsync({ resumeId, file })
    show('success', `Файл резюме обновлён: «${file.name}»`)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось обновить резюме')
  }
}

async function onDownloadResume(resume: Resume) {
  downloadingResumeId.value = resume.id
  try {
    const blob = await downloadResume(resume.id)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = resume.filename
    link.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось скачать резюме')
  } finally {
    downloadingResumeId.value = null
  }
}

function openCreateForm() {
  editingForm.value = null
  formModalOpen.value = true
}

function openEditForm(form: ApplicationForm) {
  editingForm.value = form
  formModalOpen.value = true
}

async function saveCandidateForm(payload: ApplicationFormPayload) {
  try {
    if (editingForm.value) {
      await updateFormMutation.mutateAsync({ formId: editingForm.value.id, payload })
      show('success', 'Анкета обновлена')
    } else {
      await createFormMutation.mutateAsync(payload)
      show('success', 'Анкета создана')
    }
    formModalOpen.value = false
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить анкету')
  }
}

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

    <div class="stack">
      <div v-if="isCandidate" class="profile-grid">
        <BaseCard class="stack">
          <div class="section-header">
            <div>
              <h2>Мои резюме</h2>
              <p class="muted section-hint">PDF, PNG, JPG или DOCX до 5 МБ. Используются при отклике на вакансии.</p>
            </div>
            <label class="upload-trigger">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.docx"
                class="sr-only"
                :disabled="uploadingResume"
                @change="onUploadResume"
              />
              <span class="upload-btn">{{ uploadingResume ? 'Загрузка…' : 'Загрузить резюме' }}</span>
            </label>
          </div>

          <p v-if="loadingDocs && !resumes.length" class="muted">Загрузка…</p>
          <p v-else-if="!resumes.length" class="muted">
            У вас пока нет загруженных резюме. Загрузите файл, чтобы откликаться на вакансии.
          </p>

          <div v-else class="stack-sm">
            <div v-for="resume in resumes" :key="resume.id" class="doc-row">
              <strong class="doc-row__title">{{ resume.filename }}</strong>
              <div class="row">
                <BaseButton
                  size="sm"
                  variant="secondary"
                  :loading="downloadingResumeId === resume.id"
                  @click="onDownloadResume(resume)"
                >
                  Скачать
                </BaseButton>
                <label class="upload-trigger">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.docx"
                    class="sr-only"
                    :disabled="uploadingResume"
                    @change="onReplaceResume(resume.id, $event)"
                  />
                  <span class="upload-btn upload-btn--secondary">Заменить</span>
                </label>
              </div>
            </div>
          </div>
        </BaseCard>

        <BaseCard class="stack">
          <div class="section-header">
            <div>
              <h2>Мои анкеты</h2>
              <p class="muted section-hint">Заполните анкету заранее и выбирайте нужную при отклике.</p>
            </div>
            <BaseButton size="sm" variant="primary" @click="openCreateForm">Создать анкету</BaseButton>
          </div>

          <p v-if="loadingDocs && !forms.length" class="muted">Загрузка…</p>
          <p v-else-if="!forms.length" class="muted">
            Анкет пока нет. Создайте анкету с опытом, навыками и мотивацией.
          </p>

          <div v-else class="stack-sm">
            <div v-for="(form, idx) in forms" :key="form.id" class="form-item">
              <div class="form-item__top">
                <div>
                  <strong>{{ formatFormTitle(form, idx) }}</strong>
                  <div v-if="form.workFormat" class="muted">Формат: {{ workFormatLabel[form.workFormat] }}</div>
                </div>
                <BaseButton size="sm" variant="secondary" @click="openEditForm(form)">Редактировать</BaseButton>
              </div>
              <p v-if="form.motivation" class="secondary form-item__snippet">{{ form.motivation }}</p>
              <div v-if="form.skillIds.length" class="skills-wrap">
                <SkillTag
                  v-for="skillId in form.skillIds"
                  :key="skillId"
                  :label="skillsById.get(skillId)?.name ?? skillId.slice(0, 8)"
                />
              </div>
            </div>
          </div>
        </BaseCard>
      </div>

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
    </div>

    <CandidateFormModal
      v-model:open="formModalOpen"
      :form="editingForm"
      :skills="skills"
      :loading="savingForm"
      @save="saveCandidateForm"
    />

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

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.section-header h2 {
  margin: 0;
}

.section-hint {
  margin: 4px 0 0;
  font-size: var(--font-size-s);
}

.upload-trigger {
  display: inline-flex;
  cursor: pointer;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 32px;
  padding: 0 12px;
  border-radius: var(--radius-s);
  font-size: var(--font-size-s);
  font-weight: 500;
  background: var(--color-primary);
  color: var(--color-on-primary);
  border: 1px solid var(--color-primary);
  transition: background-color 0.15s ease;
}

.upload-btn:hover {
  background: var(--color-primary-hover);
}

.upload-btn--secondary {
  background: var(--color-surface);
  color: var(--color-text);
  border-color: var(--color-border-strong);
}

.upload-btn--secondary:hover {
  background: var(--color-surface-subtle);
}

.doc-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  padding: var(--space-s) 0;
  border-bottom: 1px solid var(--color-border);
  flex-wrap: wrap;
}

.doc-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.doc-row__title {
  word-break: break-word;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-s) 0;
  border-bottom: 1px solid var(--color-border);
}

.form-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.form-item__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
}

.form-item__snippet {
  margin: 0;
  font-size: var(--font-size-s);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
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
