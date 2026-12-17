<script setup lang="ts">
import { computed, ref } from 'vue'
import { downloadResume } from '@/features/applications/api/resumes'
import { fileExtension, validateResumeFile } from '@/features/applications/resumeValidation'
import type { Resume } from '@/features/applications/types'
import { formatActiveUsage, useCandidateDocuments } from '@/features/applications/useCandidateDocuments'
import { ApiError } from '@/shared/api/http'
import { useNotifications } from '@/shared/composables/useNotifications'
import { AppIcon, BaseButton, BaseCard, ConfirmModal, EmptyState, IconButton } from '@/shared/ui'
import { downloadBlob } from '@/shared/utils/download'
import { formatDate } from '@/shared/utils/format'

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.docx'

const { show, notifyError } = useNotifications()
const { resumes, loading, uploadResumeMutation, deleteResumeMutation } = useCandidateDocuments()

const uploading = computed(() => uploadResumeMutation.isPending.value)
const deleting = computed(() => deleteResumeMutation.isPending.value)
const downloadingResumeId = ref<string | null>(null)
const resumeToDelete = ref<Resume | null>(null)

const deleteModalOpen = computed({
  get: () => resumeToDelete.value !== null,
  set: (open) => {
    if (!open) resumeToDelete.value = null
  },
})

function isInUse(resume: Resume): boolean {
  return (resume.activeApplicationCount ?? 0) > 0
}

async function onUploadResume(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  const err = validateResumeFile(file)
  if (err) {
    show('warning', err)
    return
  }

  try {
    await uploadResumeMutation.mutateAsync(file)
    show('success', `Резюме «${file.name}» загружено`)
  } catch (e) {
    notifyError(e, 'Не удалось загрузить резюме')
  }
}

async function onDownloadResume(resume: Resume) {
  downloadingResumeId.value = resume.id
  try {
    const blob = await downloadResume(resume.id)
    downloadBlob(blob, resume.filename)
  } catch (e) {
    notifyError(e, 'Не удалось скачать резюме')
  } finally {
    downloadingResumeId.value = null
  }
}

async function confirmDelete() {
  const resume = resumeToDelete.value
  if (!resume) return
  try {
    await deleteResumeMutation.mutateAsync(resume.id)
    show('success', `Резюме «${resume.filename}» удалено`)
    resumeToDelete.value = null
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      show('danger', 'Резюме прикреплено к активному отклику, его нельзя удалить до решения по отклику')
      resumeToDelete.value = null
    } else {
      notifyError(e, 'Не удалось удалить резюме')
    }
  }
}
</script>

<template>
  <div class="stack">
    <div class="tab-toolbar">
      <p class="muted tab-toolbar__hint">
        PDF, PNG, JPG или DOCX до 5 МБ. Загруженное резюме можно прикрепить к любому отклику. Чтобы обновить файл, загрузите
        новую версию, а старую удалите.
      </p>
      <label v-if="resumes.length" class="upload-trigger">
        <input type="file" :accept="ACCEPT" class="sr-only" :disabled="uploading" @change="onUploadResume" />
        <span class="upload-btn" :data-busy="uploading || undefined">
          <AppIcon name="upload" :size="16" />{{ uploading ? 'Загрузка…' : 'Загрузить резюме' }}
        </span>
      </label>
    </div>

    <EmptyState v-if="loading && !resumes.length" title="Загрузка резюме…" />
    <EmptyState
      v-else-if="!resumes.length"
      title="Резюме пока нет"
      description="Загрузите хотя бы одно резюме, чтобы быстро прикреплять его при отклике на вакансии."
    >
      <template #actions>
        <label class="upload-trigger">
          <input type="file" :accept="ACCEPT" class="sr-only" :disabled="uploading" @change="onUploadResume" />
          <span class="upload-btn" :data-busy="uploading || undefined">
            <AppIcon name="upload" :size="16" />{{ uploading ? 'Загрузка…' : 'Загрузить резюме' }}
          </span>
        </label>
      </template>
    </EmptyState>

    <BaseCard v-else padding="none">
      <ul class="doc-list" aria-label="Мои резюме">
        <li v-for="resume in resumes" :key="resume.id" class="doc-row">
          <span class="doc-row__type" aria-hidden="true">{{ fileExtension(resume.filename) }}</span>
          <div class="doc-row__main">
            <span class="doc-row__name" :title="resume.filename">{{ resume.filename }}</span>
            <span class="doc-row__meta">
              <span>Загружено {{ formatDate(resume.createdAt) }}</span>
              <span v-if="isInUse(resume)" class="doc-row__usage">
                <AppIcon name="lock" :size="16" />{{ formatActiveUsage(resume.activeApplicationCount ?? 0) }}
              </span>
            </span>
          </div>
          <div class="doc-row__actions">
            <BaseButton
              size="sm"
              variant="secondary"
              icon="download"
              :loading="downloadingResumeId === resume.id"
              @click="onDownloadResume(resume)"
            >
              Скачать
            </BaseButton>
            <IconButton
              icon="trash"
              size="sm"
              class="doc-row__delete"
              :label="
                isInUse(resume)
                  ? 'Нельзя удалить: резюме прикреплено к активному отклику'
                  : `Удалить резюме «${resume.filename}»`
              "
              :disabled="isInUse(resume)"
              @click="resumeToDelete = resume"
            />
          </div>
        </li>
      </ul>
    </BaseCard>

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить резюме?"
      confirm-label="Удалить"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    >
      <p v-if="resumeToDelete">
        Файл «{{ resumeToDelete.filename }}» пропадёт из списка, и его нельзя будет прикрепить к новым откликам. Отклики,
        к которым он уже прикреплён, сохранят его.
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

.upload-trigger {
  display: inline-flex;
  cursor: pointer;
}

.upload-trigger:has(input:disabled) {
  cursor: progress;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-s);
  min-height: 36px;
  padding: 0 16px;
  border-radius: var(--radius-m);
  font-size: var(--font-size-s);
  font-weight: var(--font-weight-semibold);
  background: var(--color-primary);
  color: var(--color-on-primary);
  border: 1px solid var(--color-primary);
  transition: background-color var(--duration-fast) var(--ease-out);
}

.upload-btn:hover {
  background: var(--color-primary-hover);
}

.upload-btn[data-busy] {
  opacity: 0.7;
}

.upload-trigger:focus-within .upload-btn {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.doc-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.doc-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-m);
  padding: var(--space-m) var(--space-ml);
}

.doc-row + .doc-row {
  border-top: 1px solid var(--color-border);
}

.doc-row__type {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-m);
  background: var(--color-surface-subtle);
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.02em;
}

.doc-row__main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.doc-row__name {
  font-weight: var(--font-weight-semibold);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.doc-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 2px var(--space-s);
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
  line-height: var(--line-height-s);
}

.doc-row__meta > span + span::before {
  content: '·';
  margin-right: var(--space-s);
  color: var(--color-text-muted);
}

.doc-row__usage {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--color-text-secondary);
}

.doc-row__actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.doc-row__delete:hover:not(:disabled) {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}

.doc-row__delete:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 560px) {
  .doc-row {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .doc-row__actions {
    grid-column: 2;
  }
}
</style>
