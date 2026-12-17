<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BackLink, BaseButton, BaseCard, BaseInput, BaseTextarea, EmptyState, RangeInput, SkillTag } from '@/shared/ui'
import { useSkills } from '@/features/catalogs/queries'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import { useCreateVacancy, useUpdateVacancy, useVacancy } from '@/features/vacancies/queries'
import { getErrorMessage } from '@/shared/utils/errors'

const { vacancyId = undefined } = defineProps<{ vacancyId?: string }>()

const SUMMARY_MAX = 300
const EXPERIENCE_MAX = 50

const router = useRouter()
const isEdit = computed(() => Boolean(vacancyId))
const backTo = computed(() => (vacancyId ? { name: 'vacancy-detail', params: { vacancyId } } : { name: 'vacancies' }))

const vacancyQuery = useVacancy(() => vacancyId ?? '')
const skillsQuery = useSkills()
const createMutation = useCreateVacancy()
const updateMutation = useUpdateVacancy(() => vacancyId ?? '')

const title = ref('')
const summary = ref('')
const description = ref('')
const city = ref('')
const salaryFrom = ref<string | number>('')
const salaryTo = ref<string | number>('')
const experienceFrom = ref<string | number>('')
const experienceTo = ref<string | number>('')
const selectedSkillIds = ref<string[]>([])
const touched = ref(false)
const formErrors = useFormErrors()
const serverErrors = formErrors.errors
const submitError = ref<string | null>(null)

watch(
  () => vacancyId,
  () => {
    touched.value = false
    formErrors.clear()
    submitError.value = null
    if (!vacancyId) {
      title.value = ''
      summary.value = ''
      description.value = ''
      city.value = ''
      salaryFrom.value = ''
      salaryTo.value = ''
      experienceFrom.value = ''
      experienceTo.value = ''
      selectedSkillIds.value = []
    }
  },
)

watch(
  () => vacancyQuery.data.value,
  (vacancy) => {
    if (!vacancy) return
    title.value = vacancy.title
    summary.value = vacancy.summary ?? ''
    description.value = vacancy.description
    city.value = vacancy.city ?? ''
    salaryFrom.value = vacancy.salaryFrom ?? ''
    salaryTo.value = vacancy.salaryTo ?? ''
    experienceFrom.value = vacancy.experienceFrom ?? ''
    experienceTo.value = vacancy.experienceTo ?? ''
    selectedSkillIds.value = vacancy.skills.map((s) => s.id)
  },
  { immediate: true },
)

const skills = computed(() => skillsQuery.data.value ?? [])
const loading = computed(() => isEdit.value && vacancyQuery.isPending.value)
const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)

const titleError = computed(() => {
  const value = title.value.trim()
  if (!value) return 'Введите название вакансии'
  if (value.length > 255) return 'Название не должно превышать 255 символов'
  return serverErrors.value.title ?? null
})

const summaryError = computed(() => {
  if (summary.value.trim().length > SUMMARY_MAX) return `Сократите описание до ${SUMMARY_MAX} символов`
  return serverErrors.value.summary ?? null
})

const descriptionError = computed(() => {
  if (!description.value.trim()) return 'Введите описание вакансии'
  return serverErrors.value.description ?? null
})

const cityError = computed(() => serverErrors.value.city ?? null)

function toNumber(value: string | number): number | null {
  return value === '' ? null : Number(value)
}

const salaryFromError = computed(() => {
  const from = toNumber(salaryFrom.value)
  if (from !== null && from < 0) return 'Сумма не может быть отрицательной'
  return serverErrors.value.salaryFrom ?? null
})

const salaryToError = computed(() => {
  const from = toNumber(salaryFrom.value)
  const to = toNumber(salaryTo.value)
  if (to !== null && to < 0) return 'Сумма не может быть отрицательной'
  if (from !== null && to !== null && from > to) return 'Меньше значения «от»'
  return serverErrors.value.salaryTo ?? null
})

function experienceBoundError(value: number | null): string | null {
  if (value === null) return null
  if (!Number.isInteger(value) || value < 0 || value > EXPERIENCE_MAX) return `Целое число лет от 0 до ${EXPERIENCE_MAX}`
  return null
}

const experienceFromError = computed(
  () => experienceBoundError(toNumber(experienceFrom.value)) ?? serverErrors.value.experienceFrom ?? null,
)

const experienceToError = computed(() => {
  const from = toNumber(experienceFrom.value)
  const to = toNumber(experienceTo.value)
  const boundError = experienceBoundError(to)
  if (boundError) return boundError
  if (from !== null && to !== null && from > to) return 'Меньше значения «от»'
  return serverErrors.value.experienceTo ?? null
})

function toggleSkill(skillId: string) {
  if (selectedSkillIds.value.includes(skillId)) {
    selectedSkillIds.value = selectedSkillIds.value.filter((id) => id !== skillId)
  } else {
    selectedSkillIds.value = [...selectedSkillIds.value, skillId]
  }
}

async function submit() {
  touched.value = true
  formErrors.clear()
  submitError.value = null
  const errors = [
    titleError.value,
    summaryError.value,
    descriptionError.value,
    salaryFromError.value,
    salaryToError.value,
    experienceFromError.value,
    experienceToError.value,
  ]
  if (errors.some(Boolean)) return

  const payload = {
    title: title.value.trim(),
    summary: summary.value.trim() || null,
    description: description.value.trim(),
    city: city.value.trim() || null,
    salaryFrom: toNumber(salaryFrom.value),
    salaryTo: toNumber(salaryTo.value),
    experienceFrom: toNumber(experienceFrom.value),
    experienceTo: toNumber(experienceTo.value),
    skillIds: selectedSkillIds.value,
  }

  try {
    const saved = isEdit.value
      ? await updateMutation.mutateAsync(payload)
      : await createMutation.mutateAsync(payload)
    await router.replace({ name: 'vacancy-detail', params: { vacancyId: saved.id } })
  } catch (e) {
    formErrors.applyApiError(e)
    submitError.value = getErrorMessage(e, 'Не удалось сохранить вакансию')
  }
}
</script>

<template>
  <div class="page">
    <div class="back-link">
      <BackLink :to="backTo">{{ isEdit ? 'К вакансии' : 'К каталогу вакансий' }}</BackLink>
    </div>

    <EmptyState v-if="loading" title="Загрузка вакансии…" />

    <BaseCard v-else class="form-card" padding="lg">
      <h1>{{ isEdit ? 'Редактирование вакансии' : 'Новая вакансия' }}</h1>

      <form class="stack" novalidate @submit.prevent="submit">
        <BaseInput
          v-model="title"
          label="Название вакансии"
          placeholder="Senior Kotlin Developer"
          :error="touched ? titleError : null"
          required
        />

        <BaseTextarea
          v-model="summary"
          label="Кратко о вакансии"
          placeholder="Главная задача и чем интересна работа, в одном-двух предложениях"
          hint="Показывается в списке вакансий под названием"
          :rows="2"
          :maxlength="SUMMARY_MAX"
          :error="touched ? summaryError : null"
        />

        <BaseInput
          v-model="city"
          class="city"
          label="Город"
          placeholder="Санкт-Петербург"
          :error="touched ? cityError : null"
        />

        <div class="form-grid">
          <RangeInput
            v-model:from="experienceFrom"
            v-model:to="experienceTo"
            label="Опыт работы, лет"
            from-placeholder="от 1"
            to-placeholder="до 3"
            :max="EXPERIENCE_MAX"
            :step="1"
            :from-error="touched ? experienceFromError : null"
            :to-error="touched ? experienceToError : null"
            hint="Оставьте пустым, если опыт не важен; 0 в поле «до» — без опыта"
          />
          <RangeInput
            v-model:from="salaryFrom"
            v-model:to="salaryTo"
            label="Зарплата, ₽"
            from-placeholder="от 150 000"
            to-placeholder="до 220 000"
            :step="5000"
            :from-error="touched ? salaryFromError : null"
            :to-error="touched ? salaryToError : null"
            hint="Вилка или одна граница; без суммы вакансия не попадёт в фильтр по зарплате"
          />
        </div>

        <BaseTextarea
          v-model="description"
          label="Описание вакансии"
          placeholder="Опишите задачи, требования и условия работы"
          :rows="8"
          :error="touched ? descriptionError : null"
          required
        />

        <div v-if="skills.length" class="stack-sm">
          <span class="field-label">Ключевые навыки</span>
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

        <p v-if="submitError" class="field-error">{{ submitError }}</p>

        <div class="row">
          <BaseButton variant="primary" type="submit" :loading="saving">
            {{ isEdit ? 'Сохранить изменения' : 'Создать вакансию' }}
          </BaseButton>
          <BaseButton variant="secondary" :to="backTo">Отмена</BaseButton>
        </div>
      </form>
    </BaseCard>
  </div>
</template>

<style scoped>
.back-link {
  margin-bottom: var(--space-m);
  font-size: var(--font-size-s);
}

.form-card {
  max-width: 760px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.form-card h1 {
  margin-bottom: var(--space-l);
}

.city {
  max-width: calc(50% - var(--space-m) / 2);
}

.field-label {
  font-size: var(--font-size-s);
  font-weight: 500;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .city {
    max-width: none;
  }
}
</style>
