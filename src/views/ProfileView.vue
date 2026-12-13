<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { downloadResume } from '@/api/resumes'
import type { ApplicationForm, ApplicationFormPayload, Resume } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import CandidateFormModal from '@/components/CandidateFormModal.vue'
import { BaseButton, BaseCard, BaseInput, ConfirmModal, EmptyState, SkillTag, StatusBadge } from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import { formatFormTitle, useCandidateDocuments } from '@/composables/useCandidateDocuments'
import { useSkills } from '@/composables/useCatalogs'
import { useChangePassword, useDeleteAccount, useUpdateProfile } from '@/composables/useProfile'
import { useSession } from '@/composables/useSession'
import { roleDisplayLabel } from '@/navigation'
import { workFormatLabel } from '@/utils/format'

type ProfileTab = 'profile' | 'resumes' | 'forms'

const MAX_RESUME_BYTES = 5 * 1024 * 1024
const ALLOWED_EXTENSIONS = /\.(pdf|png|jpe?g|docx)$/i

const route = useRoute()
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

const activeTab = computed<ProfileTab>(() => {
  if (!isCandidate.value) return 'profile'
  const raw = route.query.tab
  if (raw === 'resumes' || raw === 'forms') return raw
  return 'profile'
})

function selectTab(tab: ProfileTab) {
  void router.replace({ query: tab === 'profile' ? {} : { tab } })
}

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

function fileExtension(filename: string): string {
  const ext = filename.split('.').pop()?.toUpperCase() ?? 'FILE'
  return ext.length <= 5 ? ext : 'FILE'
}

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
        <h1>Личный кабинет</h1>
        <div v-if="person" class="row profile-meta">
          <StatusBadge tone="info" :label="roleDisplayLabel[person.role]" />
          <span v-if="person.company" class="muted">Компания: {{ person.company.name }}</span>
          <span v-if="person.team" class="muted">Команда: {{ person.team.name }}</span>
        </div>
      </div>
    </div>

    <div v-if="isCandidate" class="tabs" role="tablist" aria-label="Разделы личного кабинета">
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :data-active="activeTab === 'profile'"
        :aria-selected="activeTab === 'profile'"
        @click="selectTab('profile')"
      >
        Профиль
      </button>
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :data-active="activeTab === 'resumes'"
        :aria-selected="activeTab === 'resumes'"
        @click="selectTab('resumes')"
      >
        Мои резюме
        <span v-if="resumes.length" class="tab-btn__count">{{ resumes.length }}</span>
      </button>
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :data-active="activeTab === 'forms'"
        :aria-selected="activeTab === 'forms'"
        @click="selectTab('forms')"
      >
        Мои анкеты
        <span v-if="forms.length" class="tab-btn__count">{{ forms.length }}</span>
      </button>
    </div>

    <BannerList :banners="banners" @dismiss="dismiss" />

    <div v-if="activeTab === 'profile'" class="profile-grid">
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

    <div v-else-if="activeTab === 'resumes'" class="stack">
      <div class="tab-toolbar">
        <p class="muted tab-toolbar__hint">
          Поддерживаются файлы PDF, PNG, JPG и DOCX размером до 5 МБ. Загруженные резюме можно выбирать при отклике на вакансии.
        </p>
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

      <EmptyState v-if="loadingDocs && !resumes.length" title="Загрузка резюме…" />
      <EmptyState
        v-else-if="!resumes.length"
        title="Резюме пока нет"
        description="Загрузите хотя бы одно резюме, чтобы быстро прикреплять его при отклике на вакансии."
      >
        <template #actions>
          <label class="upload-trigger">
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.docx"
              class="sr-only"
              :disabled="uploadingResume"
              @change="onUploadResume"
            />
            <span class="upload-btn">Загрузить резюме</span>
          </label>
        </template>
      </EmptyState>

      <div v-else class="stack-sm">
        <BaseCard v-for="resume in resumes" :key="resume.id" class="resume-card">
          <div class="resume-card__info">
            <StatusBadge tone="neutral" :label="fileExtension(resume.filename)" />
            <strong class="resume-card__name">{{ resume.filename }}</strong>
          </div>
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
              <span class="upload-btn upload-btn--secondary">Заменить файл</span>
            </label>
          </div>
        </BaseCard>
      </div>
    </div>

    <div v-else-if="activeTab === 'forms'" class="stack">
      <div class="tab-toolbar">
        <p class="muted tab-toolbar__hint">
          Создайте одну или несколько анкет под разные направления и выбирайте нужную при отклике.
        </p>
        <BaseButton variant="primary" @click="openCreateForm">Создать анкету</BaseButton>
      </div>

      <EmptyState v-if="loadingDocs && !forms.length" title="Загрузка анкет…" />
      <EmptyState
        v-else-if="!forms.length"
        title="Анкет пока нет"
        description="Заполните анкету с опытом, учебным заведением, навыками и мотивацией."
      >
        <template #actions>
          <BaseButton variant="primary" @click="openCreateForm">Создать анкету</BaseButton>
        </template>
      </EmptyState>

      <div v-else class="forms-grid">
        <BaseCard v-for="(form, idx) in forms" :key="form.id" class="form-card stack-sm">
          <div class="form-card__header">
            <div>
              <h3>{{ formatFormTitle(form, idx) }}</h3>
              <div class="form-card__meta muted">
                <span v-if="form.university">{{ form.university }}</span>
                <span v-if="form.university && form.workFormat">·</span>
                <span v-if="form.workFormat">{{ workFormatLabel[form.workFormat] }}</span>
              </div>
            </div>
            <BaseButton size="sm" variant="secondary" @click="openEditForm(form)">Редактировать</BaseButton>
          </div>

          <div v-if="form.motivation" class="form-card__field">
            <span class="form-card__label">Мотивация</span>
            <p class="secondary form-card__text">{{ form.motivation }}</p>
          </div>

          <div v-if="form.jobExp" class="form-card__field">
            <span class="form-card__label">Опыт работы</span>
            <p class="secondary form-card__text">{{ form.jobExp }}</p>
          </div>

          <div v-if="form.petProjects" class="form-card__field">
            <span class="form-card__label">Pet-проекты</span>
            <p class="secondary form-card__text">{{ form.petProjects }}</p>
          </div>

          <div v-if="form.skillIds.length" class="skills-wrap">
            <SkillTag
              v-for="skillId in form.skillIds"
              :key="skillId"
              :label="skillsById.get(skillId)?.name ?? skillId.slice(0, 8)"
            />
          </div>
        </BaseCard>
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

.tabs {
  display: flex;
  gap: var(--space-s);
  flex-wrap: wrap;
  margin-bottom: var(--space-l);
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font: inherit;
  padding: 8px 16px;
  border-radius: var(--radius-m);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-s);
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.tab-btn:hover {
  background: var(--color-surface-subtle);
}

.tab-btn[data-active='true'] {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 600;
}

.tab-btn__count {
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-subtle);
  font-size: var(--font-size-xs);
  font-weight: 600;
}

.tab-btn[data-active='true'] .tab-btn__count {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-l);
  align-items: start;
}

.tab-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.tab-toolbar__hint {
  margin: 0;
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
  min-height: 38px;
  padding: 0 16px;
  border-radius: var(--radius-m);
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
  min-height: 32px;
  padding: 0 12px;
  border-radius: var(--radius-s);
  background: var(--color-surface);
  color: var(--color-text);
  border-color: var(--color-border-strong);
}

.upload-btn--secondary:hover {
  background: var(--color-surface-subtle);
}

.resume-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.resume-card__info {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  min-width: 0;
}

.resume-card__name {
  word-break: break-word;
}

.forms-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
  align-items: start;
}

.form-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-m);
}

.form-card__header h3 {
  margin: 0;
}

.form-card__meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 2px;
  font-size: var(--font-size-s);
}

.form-card__field {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.form-card__label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
}

.form-card__text {
  margin: 0;
  font-size: var(--font-size-s);
  white-space: pre-line;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: var(--space-xs);
}

.danger-card {
  border-color: var(--color-danger-soft);
}

@media (max-width: 820px) {
  .profile-grid,
  .forms-grid {
    grid-template-columns: 1fr;
  }
}
</style>
