<script setup lang="ts">
import { computed, ref } from 'vue'
import CandidateFormModal from '@/features/applications/components/CandidateFormModal.vue'
import type { ApplicationForm, ApplicationFormPayload } from '@/features/applications/types'
import { formatActiveUsage, useCandidateDocuments } from '@/features/applications/useCandidateDocuments'
import { useSkills } from '@/features/catalogs/queries'
import { ApiError } from '@/shared/api/http'
import { getErrorMessage } from '@/shared/utils/errors'
import { useNotifications } from '@/shared/composables/useNotifications'
import { AppIcon, BaseButton, BaseCard, ConfirmModal, EmptyState, IconButton, SkillTag } from '@/shared/ui'
import { formatDate, workFormatLabel } from '@/shared/utils/format'

const VISIBLE_SKILLS = 6

const { show, notifyError } = useNotifications()
const skillsQuery = useSkills()
const skills = computed(() => skillsQuery.data.value ?? [])
const skillsById = computed(() => new Map(skills.value.map((s) => [s.id, s])))

const { forms, loading, createFormMutation, updateFormMutation, deleteFormMutation } = useCandidateDocuments()

const formModalOpen = ref(false)
const editingForm = ref<ApplicationForm | null>(null)
const viewOnly = ref(false)
const copySource = ref<ApplicationForm | null>(null)
const saveError = ref<string | null>(null)
const lockedWhileEditing = ref(false)
const savingForm = computed(() => createFormMutation.isPending.value || updateFormMutation.isPending.value)

const formToDelete = ref<ApplicationForm | null>(null)
const deleting = computed(() => deleteFormMutation.isPending.value)
const deleteModalOpen = computed({
  get: () => formToDelete.value !== null,
  set: (open) => {
    if (!open) formToDelete.value = null
  },
})

interface FormRow {
  form: ApplicationForm
  title: string
  meta: string[]
  skillNames: string[]
  hiddenSkills: number
  sections: { label: string; filled: boolean }[]
  inUse: boolean
  editable: boolean
}

const rows = computed<FormRow[]>(() =>
  forms.value.map((form) => {
    const meta = [`Создана ${formatDate(form.createdAt)}`]
    if (form.workFormat) meta.push(workFormatLabel[form.workFormat])
    if (form.university) meta.push(form.university)
    const skillNames = form.skillIds.map((id) => skillsById.value.get(id)?.name ?? '…')
    return {
      form,
      title: form.name ?? 'Без названия',
      meta,
      skillNames: skillNames.slice(0, VISIBLE_SKILLS),
      hiddenSkills: Math.max(0, skillNames.length - VISIBLE_SKILLS),
      sections: [
        { label: 'Мотивация', filled: Boolean(form.motivation) },
        { label: 'Опыт работы', filled: Boolean(form.jobExp) },
        { label: 'Pet-проекты', filled: Boolean(form.petProjects) },
      ],
      inUse: (form.activeApplicationCount ?? 0) > 0,
      editable: form.editable !== false,
    }
  }),
)

function openModal(form: ApplicationForm | null, { readonly = false, copyFrom = null as ApplicationForm | null } = {}) {
  editingForm.value = form
  viewOnly.value = readonly
  copySource.value = copyFrom
  saveError.value = null
  lockedWhileEditing.value = false
  formModalOpen.value = true
}

function openCreateForm() {
  openModal(null)
}

function openForm(form: ApplicationForm) {
  openModal(form, { readonly: form.editable === false })
}

function copyForm(form: ApplicationForm) {
  openModal(null, { copyFrom: form })
}

async function saveCandidateForm(payload: ApplicationFormPayload) {
  saveError.value = null
  const target = lockedWhileEditing.value ? null : editingForm.value
  try {
    if (target) {
      await updateFormMutation.mutateAsync({ formId: target.id, payload })
      show('success', 'Анкета обновлена')
    } else {
      await createFormMutation.mutateAsync(payload)
      show('success', 'Анкета создана')
    }
    formModalOpen.value = false
  } catch (e) {
    if (target && e instanceof ApiError && e.status === 409) {
      lockedWhileEditing.value = true
      saveError.value =
        'Пока вы редактировали, отклик с этой анкетой взяли на рассмотрение, и изменить её уже нельзя. ' +
        'Сохраните изменения как новую анкету.'
    } else {
      saveError.value = getErrorMessage(e, 'Не удалось сохранить анкету. Попробуйте ещё раз.')
    }
  }
}

async function confirmDelete() {
  const form = formToDelete.value
  if (!form) return
  try {
    await deleteFormMutation.mutateAsync(form.id)
    show('success', form.name ? `Анкета «${form.name}» удалена` : 'Анкета удалена')
    formToDelete.value = null
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      show('danger', 'Анкета прикреплена к активному отклику, её нельзя удалить до решения по отклику')
      formToDelete.value = null
    } else {
      notifyError(e, 'Не удалось удалить анкету')
    }
  }
}
</script>

<template>
  <div class="stack">
    <div class="tab-toolbar">
      <p class="muted tab-toolbar__hint">
        Заведите анкеты под разные направления, дайте им понятные названия и выбирайте нужную при отклике.
      </p>
      <BaseButton v-if="forms.length" variant="primary" icon="plus" @click="openCreateForm">Создать анкету</BaseButton>
    </div>

    <EmptyState v-if="loading && !forms.length" title="Загрузка анкет…" />
    <EmptyState
      v-else-if="!forms.length"
      title="Анкет пока нет"
      description="Заполните анкету с опытом, учебным заведением, навыками и мотивацией."
    >
      <template #actions>
        <BaseButton variant="primary" icon="plus" @click="openCreateForm">Создать анкету</BaseButton>
      </template>
    </EmptyState>

    <BaseCard v-else padding="none">
      <ul class="form-list" aria-label="Мои анкеты">
        <li v-for="row in rows" :key="row.form.id" class="form-row">
          <div class="form-row__main">
            <h3 class="form-row__title">
              <button
                type="button"
                class="form-row__open"
                :data-unnamed="!row.form.name || undefined"
                @click="openForm(row.form)"
              >
                {{ row.title }}
              </button>
            </h3>

            <p class="form-row__meta">
              <span v-for="item in row.meta" :key="item">{{ item }}</span>
              <span v-if="row.inUse" class="form-row__usage">
                <AppIcon name="lock" :size="16" />{{ formatActiveUsage(row.form.activeApplicationCount ?? 0) }}
              </span>
            </p>

            <div class="form-row__skills">
              <template v-if="row.skillNames.length">
                <SkillTag v-for="(name, idx) in row.skillNames" :key="`${name}-${idx}`" :label="name" />
                <span v-if="row.hiddenSkills" class="form-row__more">+{{ row.hiddenSkills }}</span>
              </template>
              <span v-else class="form-row__empty">Навыки не указаны</span>
            </div>

            <ul class="form-row__sections" aria-label="Разделы анкеты">
              <li v-for="section in row.sections" :key="section.label" :data-filled="section.filled">
                <AppIcon
                  :name="section.filled ? 'check' : 'minus'"
                  :size="16"
                  :label="section.filled ? 'заполнено' : 'не заполнено'"
                />
                {{ section.label }}
              </li>
            </ul>
          </div>

          <div class="form-row__actions">
            <BaseButton v-if="row.editable" size="sm" variant="secondary" icon="edit" @click="openForm(row.form)">
              Редактировать
            </BaseButton>
            <BaseButton v-else size="sm" variant="secondary" icon="eye" @click="openForm(row.form)">
              Просмотреть
            </BaseButton>
            <IconButton
              icon="copy"
              size="sm"
              :label="`Создать копию анкеты «${row.title}»`"
              @click="copyForm(row.form)"
            />
            <IconButton
              icon="trash"
              size="sm"
              class="form-row__delete"
              :label="row.inUse ? 'Нельзя удалить: анкета прикреплена к активному отклику' : `Удалить анкету «${row.title}»`"
              :disabled="row.inUse"
              @click="formToDelete = row.form"
            />
          </div>
        </li>
      </ul>
    </BaseCard>

    <CandidateFormModal
      v-model:open="formModalOpen"
      :form="editingForm"
      :source="copySource"
      :readonly="viewOnly"
      :error="saveError"
      :save-as-new="lockedWhileEditing"
      :skills="skills"
      :loading="savingForm"
      @save="saveCandidateForm"
      @copy="copyForm"
    />

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить анкету?"
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    >
      <p v-if="formToDelete">
        Анкета «{{ formToDelete.name ?? `от ${formatDate(formToDelete.createdAt)}` }}» пропадёт из списка, и её нельзя
        будет выбрать при новых откликах. Отклики, к которым она уже прикреплена, сохранят её.
      </p>
    </ConfirmModal>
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
  max-width: 72ch;
}

.form-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.form-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--space-m);
  padding: var(--space-m) var(--space-ml);
}

.form-row + .form-row {
  border-top: 1px solid var(--color-border);
}

.form-row__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  min-width: 0;
}

.form-row__title {
  margin: 0;
  min-width: 0;
}

.form-row__open {
  max-width: 100%;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--color-text);
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.form-row__open:hover {
  color: var(--color-primary);
}

.form-row__open[data-unnamed] {
  color: var(--color-text-muted);
  font-weight: var(--font-weight-regular);
}

.form-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 2px var(--space-s);
  margin: -4px 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
  line-height: var(--line-height-s);
}

.form-row__meta > span + span::before {
  content: '·';
  margin-right: var(--space-s);
  color: var(--color-text-muted);
}

.form-row__usage {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--color-text-secondary);
}

.form-row__skills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.form-row__more,
.form-row__empty {
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
}

.form-row__sections {
  display: flex;
  flex-wrap: wrap;
  gap: 4px var(--space-m);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--font-size-s);
  line-height: var(--line-height-s);
}

.form-row__sections li {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--color-text-secondary);
}

.form-row__sections li[data-filled='true'] :deep(svg) {
  color: var(--color-success);
}

.form-row__sections li[data-filled='false'] {
  color: var(--color-text-muted);
}

.form-row__actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.form-row__delete:hover:not(:disabled) {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}

.form-row__delete:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 560px) {
  .form-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
