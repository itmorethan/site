<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BaseButton, BaseCard, BaseInput, BaseTextarea, EmptyState, SkillTag } from '@/shared/ui'
import { useSkills } from '@/features/catalogs/queries'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import { useCreateVacancy, useUpdateVacancy, useVacancy } from '@/features/vacancies/queries'
import { getErrorMessage } from '@/shared/utils/errors'

const { vacancyId = undefined } = defineProps<{ vacancyId?: string }>()

const router = useRouter()
const isEdit = computed(() => Boolean(vacancyId))
const backTo = computed(() => (vacancyId ? { name: 'vacancy-detail', params: { vacancyId } } : { name: 'vacancies' }))

const vacancyQuery = useVacancy(() => vacancyId ?? '')
const skillsQuery = useSkills()
const createMutation = useCreateVacancy()
const updateMutation = useUpdateVacancy(() => vacancyId ?? '')

const title = ref('')
const description = ref('')
const city = ref('')
const salary = ref<string | number>('')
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
      description.value = ''
      city.value = ''
      salary.value = ''
      selectedSkillIds.value = []
    }
  },
)

watch(
  () => vacancyQuery.data.value,
  (vacancy) => {
    if (!vacancy) return
    title.value = vacancy.title
    description.value = vacancy.description
    city.value = vacancy.city ?? ''
    salary.value = vacancy.salary ?? ''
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

const descriptionError = computed(() => {
  if (!description.value.trim()) return 'Введите описание вакансии'
  return serverErrors.value.description ?? null
})

const cityError = computed(() => serverErrors.value.city ?? null)

const salaryError = computed(() => {
  if (salary.value !== '' && Number(salary.value) < 0) return 'Зарплата не может быть отрицательной'
  return serverErrors.value.salary ?? null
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
  if (titleError.value || descriptionError.value || salaryError.value) return

  const payload = {
    title: title.value.trim(),
    description: description.value.trim(),
    city: city.value.trim() || null,
    salary: salary.value === '' ? null : Number(salary.value),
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
      <RouterLink :to="backTo">
        ← {{ isEdit ? 'К вакансии' : 'К каталогу вакансий' }}
      </RouterLink>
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

        <div class="form-grid">
          <BaseInput
            v-model="city"
            label="Город"
            placeholder="Санкт-Петербург"
            :error="touched ? cityError : null"
          />
          <BaseInput
            v-model="salary"
            label="Зарплата от, ₽"
            type="number"
            min="0"
            step="5000"
            placeholder="180000"
            :error="touched ? salaryError : null"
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
}
</style>
