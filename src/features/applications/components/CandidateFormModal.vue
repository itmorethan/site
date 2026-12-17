<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ApplicationForm, ApplicationFormPayload } from '@/features/applications/types'
import type { Skill, WorkFormat } from '@/shared/api/types'
import {
  AppIcon,
  BaseButton,
  BaseInput,
  BaseModal,
  BaseSelect,
  BaseTextarea,
  SkillTag,
  type SelectOption,
} from '@/shared/ui'
import { workFormatLabel } from '@/shared/utils/format'

const open = defineModel<boolean>('open', { default: false })

const {
  form = null,
  source = null,
  readonly = false,
  error = null,
  saveAsNew = false,
  skills = [],
  loading = false,
} = defineProps<{
  form?: ApplicationForm | null
  source?: ApplicationForm | null
  readonly?: boolean
  error?: string | null
  saveAsNew?: boolean
  skills?: Skill[]
  loading?: boolean
}>()

const emit = defineEmits<{
  save: [payload: ApplicationFormPayload]
  copy: [form: ApplicationForm]
}>()

const NAME_MAX = 100

const name = ref('')
const university = ref('')
const workFormat = ref<WorkFormat | ''>('')
const motivation = ref('')
const jobExp = ref('')
const petProjects = ref('')
const selectedSkillIds = ref<string[]>([])

const isEdit = computed(() => form !== null && !readonly)
const skillsById = computed(() => new Map(skills.map((s) => [s.id, s])))

const title = computed(() => {
  if (readonly) return form?.name ?? 'Анкета'
  if (isEdit.value) return 'Редактирование анкеты'
  return source ? 'Копия анкеты' : 'Новая анкета'
})

const workFormatOptions: SelectOption[] = [
  { value: 'OFFICE', label: workFormatLabel.OFFICE },
  { value: 'DISTANT', label: workFormatLabel.DISTANT },
  { value: 'HYBRID', label: workFormatLabel.HYBRID },
]

function copyName(original: string | null): string {
  if (!original) return ''
  const suffix = ' (копия)'
  return original.slice(0, NAME_MAX - suffix.length) + suffix
}

watch(
  [open, () => form, () => source],
  ([isOpen, current, copyFrom]) => {
    if (!isOpen) return
    const base = current ?? copyFrom
    name.value = current ? (current.name ?? '') : copyName(copyFrom?.name ?? null)
    university.value = base?.university ?? ''
    workFormat.value = base?.workFormat ?? ''
    motivation.value = base?.motivation ?? ''
    jobExp.value = base?.jobExp ?? ''
    petProjects.value = base?.petProjects ?? ''
    selectedSkillIds.value = [...(base?.skillIds ?? [])]
  },
  { immediate: true },
)

function toggleSkill(skillId: string) {
  if (selectedSkillIds.value.includes(skillId)) {
    selectedSkillIds.value = selectedSkillIds.value.filter((id) => id !== skillId)
  } else {
    selectedSkillIds.value = [...selectedSkillIds.value, skillId]
  }
}

function submit() {
  emit('save', {
    name: name.value.trim() || null,
    university: university.value.trim() || null,
    workFormat: workFormat.value || null,
    motivation: motivation.value.trim() || null,
    jobExp: jobExp.value.trim() || null,
    petProjects: petProjects.value.trim() || null,
    skillIds: selectedSkillIds.value,
  })
}

const submitLabel = computed(() => {
  if (saveAsNew) return 'Сохранить как новую'
  return isEdit.value ? 'Сохранить' : 'Создать анкету'
})
</script>

<template>
  <BaseModal v-model:open="open" :title="title" size="lg">
    <div v-if="readonly && form" class="stack">
      <div class="notice" data-kind="info">
        <AppIcon class="notice__icon" name="lock" />
        <p>
          Анкета прикреплена к отклику, который уже рассматривают, поэтому изменить её нельзя. Создайте копию и правьте
          её: копию можно выбрать при следующих откликах.
        </p>
      </div>

      <dl class="facts view-facts">
        <dt>Учебное заведение</dt>
        <dd>{{ form.university || 'Не указано' }}</dd>
        <dt>Формат работы</dt>
        <dd>{{ form.workFormat ? workFormatLabel[form.workFormat] : 'Не указан' }}</dd>
        <dt>Мотивация</dt>
        <dd class="view-text">{{ form.motivation || 'Не заполнено' }}</dd>
        <dt>Опыт работы</dt>
        <dd class="view-text">{{ form.jobExp || 'Не заполнено' }}</dd>
        <dt>Pet-проекты и ссылки</dt>
        <dd class="view-text">{{ form.petProjects || 'Не заполнено' }}</dd>
        <dt>Навыки</dt>
        <dd>
          <div v-if="form.skillIds.length" class="skills-wrap">
            <SkillTag
              v-for="skillId in form.skillIds"
              :key="skillId"
              :label="skillsById.get(skillId)?.name ?? '…'"
            />
          </div>
          <template v-else>Не указаны</template>
        </dd>
      </dl>
    </div>

    <form v-else id="candidate-form-editor" class="stack" novalidate @submit.prevent="submit">
      <div v-if="error" class="notice" data-kind="danger" role="alert">
        <AppIcon class="notice__icon" name="alertCircle" />
        <p>{{ error }}</p>
      </div>

      <BaseInput
        v-model="name"
        label="Название анкеты"
        placeholder="Например, Backend-стажировка"
        hint="Поможет быстро выбрать нужную анкету при отклике"
        :maxlength="NAME_MAX"
      />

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
        placeholder="Почему вас интересует развитие в команде?"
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
        <span class="field-label">Навыки</span>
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
    </form>

    <template #footer>
      <template v-if="readonly && form">
        <BaseButton variant="secondary" @click="open = false">Закрыть</BaseButton>
        <BaseButton variant="primary" icon="copy" @click="emit('copy', form)">Создать копию</BaseButton>
      </template>
      <template v-else>
        <BaseButton variant="secondary" @click="open = false">Отмена</BaseButton>
        <BaseButton variant="primary" type="submit" form="candidate-form-editor" :loading="loading">
          {{ submitLabel }}
        </BaseButton>
      </template>
    </template>
  </BaseModal>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.field-label {
  font-size: var(--font-size-s);
  font-weight: 500;
  color: var(--color-text);
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-m);
  border-radius: var(--radius-m);
  font-size: var(--font-size-s);
  line-height: var(--line-height-s);
  color: var(--color-text);
}

.notice__icon {
  flex: none;
  margin-top: 1px;
}

.notice[data-kind='info'] {
  background: var(--color-primary-soft);
}

.notice[data-kind='info'] .notice__icon {
  color: var(--color-primary-text);
}

.notice[data-kind='danger'] {
  background: var(--color-danger-soft);
}

.notice[data-kind='danger'] .notice__icon {
  color: var(--color-danger);
}

.view-facts {
  grid-template-columns: 200px minmax(0, 1fr);
  gap: var(--space-sm) var(--space-m);
}

.view-text {
  white-space: pre-line;
}

@media (max-width: 640px) {
  .form-grid,
  .view-facts {
    grid-template-columns: 1fr;
  }

  .view-facts dt {
    margin-top: var(--space-s);
  }
}
</style>
