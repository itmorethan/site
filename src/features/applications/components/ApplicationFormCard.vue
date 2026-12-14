<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUpdateForm } from '@/features/applications/queries'
import type { ApplicationForm } from '@/features/applications/types'
import type { Skill, WorkFormat } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput, BaseSelect, BaseTextarea, SkillTag, type SelectOption } from '@/shared/ui'
import { workFormatLabel } from '@/shared/utils/format'

const workFormatOptions: SelectOption[] = [
  { value: 'OFFICE', label: workFormatLabel.OFFICE },
  { value: 'DISTANT', label: workFormatLabel.DISTANT },
  { value: 'HYBRID', label: workFormatLabel.HYBRID },
]

const { applicationId, form, allSkills, canEdit } = defineProps<{
  applicationId: string
  form: ApplicationForm
  allSkills: Skill[]
  canEdit: boolean
}>()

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
  <BaseCard>
    <div class="section-header">
      <h2>Анкета кандидата</h2>
      <BaseButton v-if="canEdit && !editing" size="sm" variant="secondary" @click="startEdit">
        Редактировать
      </BaseButton>
    </div>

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
        <span class="field-label">Навыки</span>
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

    <dl v-else class="form-details">
      <div>
        <dt>Учебное заведение</dt>
        <dd>{{ form.university || 'Не указано' }}</dd>
      </div>
      <div>
        <dt>Формат работы</dt>
        <dd>{{ form.workFormat ? workFormatLabel[form.workFormat] : 'Не указан' }}</dd>
      </div>
      <div>
        <dt>Мотивация</dt>
        <dd class="pre-line">{{ form.motivation || 'Не указана' }}</dd>
      </div>
      <div>
        <dt>Опыт работы</dt>
        <dd class="pre-line">{{ form.jobExp || 'Не указан' }}</dd>
      </div>
      <div>
        <dt>Pet-проекты</dt>
        <dd class="pre-line">{{ form.petProjects || 'Не указаны' }}</dd>
      </div>
      <div v-if="form.skillIds.length">
        <dt>Навыки</dt>
        <dd class="skills-wrap">
          <SkillTag
            v-for="skillId in form.skillIds"
            :key="skillId"
            :label="skillMap.get(skillId) ?? skillId"
          />
        </dd>
      </div>
    </dl>
  </BaseCard>
</template>

<style scoped>
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  margin-bottom: var(--space-m);
}

.section-header h2 {
  margin: 0;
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

.form-details {
  display: grid;
  gap: var(--space-m);
  margin: 0;
}

.form-details dt {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--color-text-muted);
  margin-bottom: var(--space-xs);
}

.form-details dd {
  margin: 0;
  color: var(--color-text);
}

.pre-line {
  white-space: pre-line;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
