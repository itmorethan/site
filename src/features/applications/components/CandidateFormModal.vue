<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ApplicationForm, ApplicationFormPayload } from '@/features/applications/types'
import type { Skill, WorkFormat } from '@/shared/api/types'
import { BaseButton, BaseInput, BaseModal, BaseSelect, BaseTextarea, SkillTag, type SelectOption } from '@/shared/ui'
import { workFormatLabel } from '@/shared/utils/format'

const open = defineModel<boolean>('open', { default: false })

const {
  form = null,
  skills = [],
  loading = false,
} = defineProps<{
  form?: ApplicationForm | null
  skills?: Skill[]
  loading?: boolean
}>()

const emit = defineEmits<{
  save: [payload: ApplicationFormPayload]
}>()

const university = ref('')
const workFormat = ref<WorkFormat | ''>('')
const motivation = ref('')
const jobExp = ref('')
const petProjects = ref('')
const selectedSkillIds = ref<string[]>([])

const isEdit = computed(() => form !== null)

const workFormatOptions: SelectOption[] = [
  { value: 'OFFICE', label: workFormatLabel.OFFICE },
  { value: 'DISTANT', label: workFormatLabel.DISTANT },
  { value: 'HYBRID', label: workFormatLabel.HYBRID },
]

watch(
  [open, () => form],
  ([isOpen, current]) => {
    if (!isOpen) return
    university.value = current?.university ?? ''
    workFormat.value = current?.workFormat ?? ''
    motivation.value = current?.motivation ?? ''
    jobExp.value = current?.jobExp ?? ''
    petProjects.value = current?.petProjects ?? ''
    selectedSkillIds.value = [...(current?.skillIds ?? [])]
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
    university: university.value.trim() || null,
    workFormat: workFormat.value || null,
    motivation: motivation.value.trim() || null,
    jobExp: jobExp.value.trim() || null,
    petProjects: petProjects.value.trim() || null,
    skillIds: selectedSkillIds.value,
  })
}
</script>

<template>
  <BaseModal v-model:open="open" :title="isEdit ? 'Редактирование анкеты' : 'Новая анкета'" size="lg">
    <form id="candidate-form-editor" class="stack" novalidate @submit.prevent="submit">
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
      <BaseButton variant="secondary" @click="open = false">Отмена</BaseButton>
      <BaseButton variant="primary" type="submit" form="candidate-form-editor" :loading="loading">
        {{ isEdit ? 'Сохранить' : 'Создать анкету' }}
      </BaseButton>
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

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
