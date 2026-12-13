<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { WorkFormat } from '@/api/types'
import {
  BaseButton,
  BaseCard,
  BaseInput,
  BaseSelect,
  BaseTextarea,
  EmptyState,
  SkillTag,
  type SelectOption,
} from '@/components/ui'
import { useCreateApplication, useUploadResume } from '@/composables/useApplications'
import { useSkills } from '@/composables/useCatalogs'
import { useVacancy } from '@/composables/useVacancies'
import { formatSalary, workFormatLabel } from '@/utils/format'

const MAX_RESUME_BYTES = 5 * 1024 * 1024
const ALLOWED_EXTENSIONS = /\.(pdf|png|jpe?g|docx)$/i

const { vacancyId } = defineProps<{ vacancyId: string }>()

const vacancyQuery = useVacancy(() => vacancyId)
const skillsQuery = useSkills()
const uploadResumeMutation = useUploadResume()
const createApplicationMutation = useCreateApplication()

const vacancy = computed(() => vacancyQuery.data.value ?? null)
const skills = computed(() => skillsQuery.data.value ?? [])
const loadingVacancy = computed(() => vacancyQuery.isPending.value)

const resumeFile = ref<File | null>(null)
const fileError = ref<string | null>(null)
const university = ref('')
const workFormat = ref<WorkFormat | ''>('')
const motivation = ref('')
const petProjects = ref('')
const jobExp = ref('')
const selectedSkillIds = ref<string[]>([])
const consent = ref(false)
const touched = ref(false)
const submitError = ref<string | null>(null)
const submitted = ref(false)

const workFormatOptions: SelectOption[] = [
  { value: 'OFFICE', label: workFormatLabel.OFFICE },
  { value: 'DISTANT', label: workFormatLabel.DISTANT },
  { value: 'HYBRID', label: workFormatLabel.HYBRID },
]

const submitting = computed(() => uploadResumeMutation.isPending.value || createApplicationMutation.isPending.value)
const resumeError = computed(() => fileError.value ?? (!resumeFile.value ? 'Прикрепите файл резюме (PDF, PNG, JPG или DOCX)' : null))
const consentError = computed(() => (consent.value ? null : 'Необходимо согласие на обработку персональных данных'))

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  fileError.value = null
  if (!file) {
    resumeFile.value = null
    return
  }
  if (file.size > MAX_RESUME_BYTES) {
    fileError.value = 'Размер файла не должен превышать 5 МБ'
    resumeFile.value = null
    return
  }
  if (!ALLOWED_EXTENSIONS.test(file.name)) {
    fileError.value = 'Поддерживаются форматы PDF, PNG, JPG, DOCX'
    resumeFile.value = null
    return
  }
  resumeFile.value = file
}

function toggleSkill(skillId: string) {
  if (selectedSkillIds.value.includes(skillId)) {
    selectedSkillIds.value = selectedSkillIds.value.filter((id) => id !== skillId)
  } else {
    selectedSkillIds.value = [...selectedSkillIds.value, skillId]
  }
}

async function submit() {
  touched.value = true
  submitError.value = null
  if (resumeError.value || consentError.value || !resumeFile.value) return

  try {
    const uploaded = await uploadResumeMutation.mutateAsync(resumeFile.value)
    await createApplicationMutation.mutateAsync({
      vacancyId,
      resumeId: uploaded.id,
      form: {
        university: university.value.trim() || null,
        motivation: motivation.value.trim() || null,
        petProjects: petProjects.value.trim() || null,
        jobExp: jobExp.value.trim() || null,
        workFormat: workFormat.value || null,
        skillIds: selectedSkillIds.value,
      },
      personalDataConsent: true,
    })
    submitted.value = true
  } catch (e) {
    submitError.value = e instanceof ApiError ? e.message : 'Не удалось отправить отклик'
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <RouterLink :to="{ name: 'vacancy-detail', params: { vacancyId } }">← Вернуться к вакансии</RouterLink>
    </div>

    <EmptyState v-if="loadingVacancy" title="Загрузка вакансии…" />

    <EmptyState
      v-else-if="submitted"
      title="Отклик отправлен!"
      description="Ваша заявка принята. Следить за статусом и контестами можно в разделе вакансий и откликов."
    >
      <template #actions>
        <BaseButton variant="primary" :to="{ name: 'vacancies' }">К вакансиям</BaseButton>
        <BaseButton variant="secondary" :to="{ name: 'vacancy-detail', params: { vacancyId } }">К вакансии</BaseButton>
      </template>
    </EmptyState>

    <div v-else-if="vacancy" class="apply-layout stack">
      <BaseCard padding="sm" class="vacancy-summary">
        <div class="row">
          <div>
            <h2>{{ vacancy.title }}</h2>
            <span class="muted">{{ vacancy.company.name }} · {{ formatSalary(vacancy.salary) }}</span>
          </div>
        </div>
      </BaseCard>

      <BaseCard padding="lg">
        <h1>Отклик на вакансию</h1>

        <form class="stack" novalidate @submit.prevent="submit">
          <div class="stack-sm">
            <label class="field-label">
              Резюме <span class="req">*</span>
            </label>
            <div class="file-box" :class="{ 'file-box--invalid': touched && Boolean(resumeError) }">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.docx"
                class="file-input"
                @change="onFileChange"
              />
              <span v-if="resumeFile" class="file-name">{{ resumeFile.name }}</span>
              <span v-else class="muted">Выберите файл PDF, PNG, JPG или DOCX (до 5 МБ)</span>
            </div>
            <span v-if="touched && resumeError" class="field-error">{{ resumeError }}</span>
          </div>

          <div class="form-grid">
            <BaseInput v-model="university" label="Учебное заведение" placeholder="Университет ИТМО" />
            <BaseSelect
              v-model="workFormat"
              label="Предпочитаемый формат работы"
              placeholder="Не указан"
              :options="workFormatOptions"
            />
          </div>

          <BaseTextarea
            v-model="motivation"
            label="Мотивация"
            placeholder="Почему вас заинтересовала эта вакансия и команда?"
            :rows="3"
          />

          <BaseTextarea
            v-model="jobExp"
            label="Опыт работы"
            placeholder="Расскажите о предыдущих проектах, стажировках и обязанностях"
            :rows="3"
          />

          <BaseTextarea
            v-model="petProjects"
            label="Pet-проекты и ссылки"
            placeholder="Ссылки на GitHub, портфолио или интересные учебные проекты"
            :rows="3"
          />

          <div v-if="skills.length" class="stack-sm">
            <span class="field-label">Ваши навыки</span>
            <div class="skills-wrap">
              <SkillTag
                v-for="skill in skills"
                :key="skill.id"
                :label="skill.name"
                :active="selectedSkillIds.includes(skill.id)"
                clickable
                @click="toggleSkill(skill.id)"
              />
            </div>
          </div>

          <div class="stack-sm">
            <label class="consent-row">
              <input v-model="consent" type="checkbox" />
              <span>Я даю согласие на обработку персональных данных</span>
            </label>
            <span v-if="touched && consentError" class="field-error">{{ consentError }}</span>
          </div>

          <p v-if="submitError" class="field-error">{{ submitError }}</p>

          <div class="row">
            <BaseButton variant="primary" type="submit" :loading="submitting">Отправить отклик</BaseButton>
            <BaseButton variant="secondary" :to="{ name: 'vacancy-detail', params: { vacancyId } }">Отмена</BaseButton>
          </div>
        </form>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.apply-layout {
  max-width: 760px;
}

.vacancy-summary h2 {
  margin: 0 0 2px;
}

.field-label {
  font-size: var(--font-size-s);
  font-weight: 500;
  color: var(--color-text);
}

.req {
  color: var(--color-danger);
}

.file-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-m);
  border-radius: var(--radius-m);
  border: 1px dashed var(--color-border-strong);
  background: var(--color-background);
}

.file-box--invalid {
  border-color: var(--color-danger);
}

.file-input {
  font: inherit;
  font-size: var(--font-size-s);
}

.file-name {
  font-size: var(--font-size-s);
  font-weight: 500;
  color: var(--color-primary);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.consent-row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
  cursor: pointer;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
