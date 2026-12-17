<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUpdateForm } from '@/features/applications/queries'
import type { ApplicationForm } from '@/features/applications/types'
import type { Skill, WorkFormat } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput, BaseSelect, BaseTextarea, SkillTag, type SelectOption } from '@/shared/ui'
import { workFormatLabel } from '@/shared/utils/format'

const { applicationId, form, allSkills, canEdit } = defineProps<{
  applicationId: string
  form: ApplicationForm
  allSkills: Skill[]
  canEdit: boolean
}>()

const workFormatOptions: SelectOption[] = [
  { value: 'OFFICE', label: workFormatLabel.OFFICE },
  { value: 'DISTANT', label: workFormatLabel.DISTANT },
  { value: 'HYBRID', label: workFormatLabel.HYBRID },
]

const { show, notifyError } = useNotifications()
const updateFormMutation = useUpdateForm(() => applicationId)

const skillMap = computed(() => new Map(allSkills.map((skill) => [skill.id, skill.name])))
const updating = computed(() => updateFormMutation.isPending.value)

const editing = ref(false)
const university = ref('')
const workFormat = ref<WorkFormat | ''>('')
const motivation = ref('')
const jobExp = ref('')
const petProjects = ref('')
const selectedSkillIds = ref<string[]>([])

function startEdit() {
  university.value = form.university ?? ''
  workFormat.value = form.workFormat ?? ''
  motivation.value = form.motivation ?? ''
  jobExp.value = form.jobExp ?? ''
  petProjects.value = form.petProjects ?? ''
  selectedSkillIds.value = [...form.skillIds]
  editing.value = true
}

function toggleSkill(skillId: string) {
  if (selectedSkillIds.value.includes(skillId)) {
    selectedSkillIds.value = selectedSkillIds.value.filter((id) => id !== skillId)
  } else {
    selectedSkillIds.value = [...selectedSkillIds.value, skillId]
  }
}

async function saveForm() {
  try {
    await updateFormMutation.mutateAsync({
      formId: form.id,
      body: {
        name: form.name,
        university: university.value.trim() || null,
        workFormat: workFormat.value || null,
        motivation: motivation.value.trim() || null,
        jobExp: jobExp.value.trim() || null,
        petProjects: petProjects.value.trim() || null,
        skillIds: selectedSkillIds.value,
      },
    })
    editing.value = false
    show('success', 'Анкета обновлена')
  } catch (e) {
    notifyError(e, 'Не удалось обновить анкету')
  }
}
</script>

<template>
  <BaseCard title="Анкета кандидата">
    <template v-if="canEdit && !editing" #actions>
      <BaseButton size="sm" variant="secondary" icon="edit" @click="startEdit">Редактировать</BaseButton>
    </template>

    <form v-if="editing" class="stack" @submit.prevent="saveForm">
      <div class="form-grid">
        <BaseInput v-model="university" label="Учебное заведение" />
        <BaseSelect
          v-model="workFormat"
          label="Формат работы"
          placeholder="Не указан"
          :options="workFormatOptions"
        />
      </div>
      <BaseTextarea v-model="motivation" label="Мотивация" :rows="3" />
      <BaseTextarea v-model="jobExp" label="Опыт работы" :rows="3" />
      <BaseTextarea v-model="petProjects" label="Pet-проекты" :rows="3" />
      <div v-if="allSkills.length" class="stack-sm">
        <span class="t-label">Навыки</span>
        <div class="skills-wrap">
          <SkillTag
            v-for="skill in allSkills"
            :key="skill.id"
            :label="skill.name"
            :active="selectedSkillIds.includes(skill.id)"
            clickable
            @click="toggleSkill(skill.id)"
          />
        </div>
      </div>
      <div class="row">
        <BaseButton variant="primary" type="submit" :loading="updating">Сохранить</BaseButton>
        <BaseButton variant="secondary" :disabled="updating" @click="editing = false">Отмена</BaseButton>
      </div>
    </form>

    <dl v-else class="facts">
      <dt>Учебное заведение</dt>
      <dd>{{ form.university || 'Не указано' }}</dd>
      <dt>Формат работы</dt>
      <dd>{{ form.workFormat ? workFormatLabel[form.workFormat] : 'Не указан' }}</dd>
      <dt>Мотивация</dt>
      <dd class="pre-line">{{ form.motivation || 'Не указана' }}</dd>
      <dt>Опыт работы</dt>
      <dd class="pre-line">{{ form.jobExp || 'Не указан' }}</dd>
      <dt>Pet-проекты</dt>
      <dd class="pre-line">{{ form.petProjects || 'Не указаны' }}</dd>
      <template v-if="form.skillIds.length">
        <dt>Навыки</dt>
        <dd class="chips">
          <SkillTag v-for="skillId in form.skillIds" :key="skillId" :label="skillMap.get(skillId) ?? skillId" />
        </dd>
      </template>
    </dl>
  </BaseCard>
</template>

<style scoped>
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

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
