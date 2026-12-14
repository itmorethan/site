<script setup lang="ts">
import { computed, ref } from 'vue'
import CandidateFormModal from '@/features/applications/components/CandidateFormModal.vue'
import type { ApplicationForm, ApplicationFormPayload } from '@/features/applications/types'
import { formatFormTitle, useCandidateDocuments } from '@/features/applications/useCandidateDocuments'
import { useSkills } from '@/features/catalogs/queries'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, EmptyState, SkillTag } from '@/shared/ui'
import { workFormatLabel } from '@/shared/utils/format'

const { show, notifyError } = useNotifications()
const skillsQuery = useSkills()
const skills = computed(() => skillsQuery.data.value ?? [])
const skillsById = computed(() => new Map(skills.value.map((s) => [s.id, s])))

const { forms, loading, createFormMutation, updateFormMutation } = useCandidateDocuments()

const formModalOpen = ref(false)
const editingForm = ref<ApplicationForm | null>(null)
const savingForm = computed(() => createFormMutation.isPending.value || updateFormMutation.isPending.value)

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
    notifyError(e, 'Не удалось сохранить анкету')
  }
}
</script>

<template>
  <div class="stack">
    <div class="tab-toolbar">
      <p class="muted tab-toolbar__hint">
        Создайте одну или несколько анкет под разные направления и выбирайте нужную при отклике.
      </p>
      <BaseButton variant="primary" @click="openCreateForm">Создать анкету</BaseButton>
    </div>

    <EmptyState v-if="loading && !forms.length" title="Загрузка анкет…" />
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

    <CandidateFormModal
      v-model:open="formModalOpen"
      :form="editingForm"
      :skills="skills"
      :loading="savingForm"
      @save="saveCandidateForm"
    />
  </div>
</template>

<style scoped>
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

@media (max-width: 820px) {
  .forms-grid {
    grid-template-columns: 1fr;
  }
}
</style>
