<script setup lang="ts">
import { computed, ref } from 'vue'
import { downloadResume } from '@/features/applications/api/resumes'
import { fileExtension, validateResumeFile } from '@/features/applications/resumeValidation'
import type { Resume } from '@/features/applications/types'
import { useCandidateDocuments } from '@/features/applications/useCandidateDocuments'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, EmptyState, StatusBadge } from '@/shared/ui'
import { downloadBlob } from '@/shared/utils/download'

const { show, notifyError } = useNotifications()
const { resumes, loading, uploadResumeMutation, updateResumeMutation } = useCandidateDocuments()

const uploading = computed(() => uploadResumeMutation.isPending.value || updateResumeMutation.isPending.value)
const downloadingResumeId = ref<string | null>(null)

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

async function onReplaceResume(resumeId: string, event: Event) {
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
    await updateResumeMutation.mutateAsync({ resumeId, file })
    show('success', `Файл резюме обновлён: «${file.name}»`)
  } catch (e) {
    notifyError(e, 'Не удалось обновить резюме')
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
</script>

<template>
  <div class="stack">
    <div class="tab-toolbar">
      <p class="muted tab-toolbar__hint">
        Поддерживаются файлы PDF, PNG, JPG и DOCX размером до 5 МБ. Загруженные резюме можно выбирать при отклике на вакансии.
      </p>
      <label class="upload-trigger">
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.docx"
          class="sr-only"
          :disabled="uploading"
          @change="onUploadResume"
        />
        <span class="upload-btn">{{ uploading ? 'Загрузка…' : 'Загрузить резюме' }}</span>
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
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.docx"
            class="sr-only"
            :disabled="uploading"
            @change="onUploadResume"
          />
          <span class="upload-btn">Загрузить резюме</span>
        </label>
      </template>
    </EmptyState>

    <div v-else class="stack-sm">
      <BaseCard v-for="resume in resumes" :key="resume.id" class="resume-card">
        <div class="resume-card__info">
          <StatusBadge tone="neutral" :label="fileExtension(resume.filename)" />
          <strong class="resume-card__name">{{ resume.filename }}</strong>
        </div>
        <div class="row">
          <BaseButton
            size="sm"
            variant="secondary"
            :loading="downloadingResumeId === resume.id"
            @click="onDownloadResume(resume)"
          >
            Скачать
          </BaseButton>
          <label class="upload-trigger">
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.docx"
              class="sr-only"
              :disabled="uploading"
              @change="onReplaceResume(resume.id, $event)"
            />
            <span class="upload-btn upload-btn--secondary">Заменить файл</span>
          </label>
        </div>
      </BaseCard>
    </div>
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

.upload-trigger {
  display: inline-flex;
  cursor: pointer;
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
  min-height: 38px;
  padding: 0 16px;
  border-radius: var(--radius-m);
  font-size: var(--font-size-s);
  font-weight: 500;
  background: var(--color-primary);
  color: var(--color-on-primary);
  border: 1px solid var(--color-primary);
  transition: background-color 0.15s ease;
}

.upload-btn:hover {
  background: var(--color-primary-hover);
}

.upload-btn--secondary {
  min-height: 32px;
  padding: 0 12px;
  border-radius: var(--radius-s);
  background: var(--color-surface);
  color: var(--color-text);
  border-color: var(--color-border-strong);
}

.upload-btn--secondary:hover {
  background: var(--color-surface-subtle);
}

.resume-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-m);
  flex-wrap: wrap;
}

.resume-card__info {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  min-width: 0;
}

.resume-card__name {
  word-break: break-word;
}
</style>
