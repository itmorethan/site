<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/shared/api/http'
import { BackLink, BaseButton, BaseCard, BaseSelect, EmptyState, SkillTag, type SelectOption } from '@/shared/ui'
import { useCreateApplication } from '@/features/applications/queries'
import { formatFormTitle, useCandidateDocuments } from '@/features/applications/useCandidateDocuments'
import { useSkills } from '@/features/catalogs/queries'
import { useVacancy } from '@/features/vacancies/queries'
import { formatDate, formatSalary, workFormatLabel } from '@/shared/utils/format'

const { vacancyId } = defineProps<{ vacancyId: string }>()

const router = useRouter()
const vacancyQuery = useVacancy(() => vacancyId)
const skillsQuery = useSkills()
const createApplicationMutation = useCreateApplication()
const { resumes, forms, loading: loadingDocs } = useCandidateDocuments()

const vacancy = computed(() => vacancyQuery.data.value ?? null)
const skillsById = computed(() => new Map((skillsQuery.data.value ?? []).map((s) => [s.id, s])))
const loadingVacancy = computed(() => vacancyQuery.isPending.value)

const selectedResumeId = ref('')
const selectedFormId = ref('')
const consent = ref(false)
const touched = ref(false)
const submitError = ref<string | null>(null)

watch(
  resumes,
  (list) => {
    if (!selectedResumeId.value && list.length) {
      selectedResumeId.value = list[0].id
    }
  },
  { immediate: true },
)

watch(
  forms,
  (list) => {
    if (!selectedFormId.value && list.length) {
      selectedFormId.value = list[0].id
    }
  },
  { immediate: true },
)

const resumeOptions = computed<SelectOption[]>(() =>
  resumes.value.map((r) => ({ value: r.id, label: `${r.filename} · ${formatDate(r.createdAt)}` })),
)

const formOptions = computed<SelectOption[]>(() =>
  forms.value.map((f) => ({ value: f.id, label: formatFormTitle(f) })),
)

const selectedForm = computed(() => forms.value.find((f) => f.id === selectedFormId.value) ?? null)

const submitting = computed(() => createApplicationMutation.isPending.value)
const resumeError = computed(() => (!selectedResumeId.value ? 'Выберите резюме' : null))
const formError = computed(() => (!selectedFormId.value ? 'Выберите анкету' : null))
const consentError = computed(() => (consent.value ? null : 'Необходимо согласие на обработку персональных данных'))
const canSubmit = computed(() => Boolean(selectedResumeId.value && selectedFormId.value))

async function submit() {
  touched.value = true
  submitError.value = null
  if (resumeError.value || formError.value || consentError.value) return

  try {
    const created = await createApplicationMutation.mutateAsync({
      vacancyId,
      resumeId: selectedResumeId.value,
      formId: selectedFormId.value,
      personalDataConsent: true,
    })
    await router.replace({ name: 'application-detail', params: { applicationId: created.id } })
  } catch (e) {
    submitError.value = e instanceof ApiError ? e.message : 'Не удалось отправить отклик'
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <BackLink :to="{ name: 'vacancy-detail', params: { vacancyId } }">Вернуться к вакансии</BackLink>
    </div>

    <EmptyState v-if="loadingVacancy" title="Загрузка вакансии…" />

    <div v-else-if="vacancy" class="apply-layout stack">
      <BaseCard padding="sm" class="vacancy-summary">
        <div class="row">
          <div>
            <h2>{{ vacancy.title }}</h2>
            <span class="muted">{{ vacancy.company.name }} · {{ formatSalary(vacancy.salaryFrom, vacancy.salaryTo) }}</span>
          </div>
        </div>
      </BaseCard>

      <BaseCard padding="lg" class="stack">
        <div class="apply-header">
          <h1>Отклик на вакансию</h1>
          <BaseButton size="sm" variant="secondary" :to="{ name: 'profile', query: { tab: 'resumes' } }">
            Управлять резюме и анкетами
          </BaseButton>
        </div>

        <EmptyState v-if="loadingDocs && !resumes.length && !forms.length" title="Загрузка ваших резюме и анкет…" />

        <form v-else class="stack" novalidate @submit.prevent="submit">
          <div class="stack-sm">
            <BaseSelect
              v-if="resumes.length"
              v-model="selectedResumeId"
              label="Резюме"
              placeholder="Выберите резюме"
              :options="resumeOptions"
              :error="touched ? resumeError : null"
              required
            />
            <div v-else class="missing-box">
              <div>
                <strong>Нет загруженных резюме</strong>
                <p class="muted">Загрузите резюме в профиле, чтобы прикрепить его к отклику.</p>
              </div>
              <BaseButton size="sm" variant="primary" :to="{ name: 'profile', query: { tab: 'resumes' } }">
                Загрузить в профиле
              </BaseButton>
            </div>
          </div>

          <div class="stack-sm">
            <BaseSelect
              v-if="forms.length"
              v-model="selectedFormId"
              label="Анкета"
              placeholder="Выберите анкету"
              :options="formOptions"
              :error="touched ? formError : null"
              required
            />
            <div v-else class="missing-box">
              <div>
                <strong>Нет сохранённых анкет</strong>
                <p class="muted">Создайте анкету в профиле, чтобы выбрать её при отклике.</p>
              </div>
              <BaseButton size="sm" variant="primary" :to="{ name: 'profile', query: { tab: 'forms' } }">
                Создать в профиле
              </BaseButton>
            </div>
          </div>

          <div v-if="selectedForm" class="form-preview stack-sm">
            <div class="form-preview__title">Предпросмотр выбранной анкеты</div>
            <div class="form-preview__meta">
              <span v-if="selectedForm.university">Вуз: <strong>{{ selectedForm.university }}</strong></span>
              <span v-if="selectedForm.workFormat">
                Формат: <strong>{{ workFormatLabel[selectedForm.workFormat] }}</strong>
              </span>
            </div>
            <p v-if="selectedForm.motivation" class="secondary form-preview__text">
              <strong>Мотивация:</strong> {{ selectedForm.motivation }}
            </p>
            <p v-if="selectedForm.jobExp" class="secondary form-preview__text">
              <strong>Опыт:</strong> {{ selectedForm.jobExp }}
            </p>
            <p v-if="selectedForm.petProjects" class="secondary form-preview__text">
              <strong>Pet-проекты:</strong> {{ selectedForm.petProjects }}
            </p>
            <div v-if="selectedForm.skillIds.length" class="skills-wrap">
              <SkillTag
                v-for="skillId in selectedForm.skillIds"
                :key="skillId"
                :label="skillsById.get(skillId)?.name ?? skillId.slice(0, 8)"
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
            <BaseButton variant="primary" type="submit" :loading="submitting" :disabled="!canSubmit">
              Отправить отклик
            </BaseButton>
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

.apply-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.apply-header h1 {
  margin: 0;
}

.missing-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
  padding: var(--space-m);
  border-radius: var(--radius-m);
  border: 1px dashed var(--color-border-strong);
  background: var(--color-background);
}

.missing-box p {
  margin: 4px 0 0;
  font-size: var(--font-size-s);
}

.form-preview {
  padding: var(--space-m);
  border-radius: var(--radius-m);
  background: var(--color-background);
  border: 1px solid var(--color-border);
}

.form-preview__title {
  font-size: var(--font-size-s);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.form-preview__meta {
  display: flex;
  gap: var(--space-m);
  flex-wrap: wrap;
  font-size: var(--font-size-s);
}

.form-preview__text {
  margin: 0;
  font-size: var(--font-size-s);
  white-space: pre-line;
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
</style>
