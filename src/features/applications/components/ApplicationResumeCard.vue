<script setup lang="ts">
import { computed, ref } from 'vue'
import { downloadResume } from '@/features/applications/api/resumes'
import { useUpdateResume } from '@/features/applications/queries'
import { validateResumeFile } from '@/features/applications/resumeValidation'
import type { Resume } from '@/features/applications/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { AppIcon, BaseButton, BaseCard } from '@/shared/ui'
import { downloadBlob } from '@/shared/utils/download'

const { applicationId, resume, canDownload, canEdit } = defineProps<{
  applicationId: string
  resume: Resume
  canDownload: boolean
  canEdit: boolean
}>()

const { show, notifyError } = useNotifications()
const updateResumeMutation = useUpdateResume(() => applicationId)

const updating = computed(() => updateResumeMutation.isPending.value)
const downloading = ref(false)

async function onReplaceResume(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  const validationError = validateResumeFile(file)
  if (validationError) {
    show('danger', validationError)
    return
  }

  try {
    await updateResumeMutation.mutateAsync({ resumeId: resume.id, file })
    show('success', 'Файл резюме обновлён')
  } catch (e) {
    notifyError(e, 'Не удалось обновить резюме')
  }
}

async function onDownloadResume() {
  downloading.value = true
  try {
    const blob = await downloadResume(resume.id)
    downloadBlob(blob, resume.filename)
  } catch (e) {
    notifyError(e, 'Не удалось скачать резюме')
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <BaseCard title="Резюме">
    <div class="file">
      <span class="file__icon"><AppIcon name="file" /></span>
      <span class="file__name">{{ resume.filename }}</span>
      <div v-if="canDownload || canEdit" class="file__actions">
        <BaseButton
          v-if="canDownload"
          size="sm"
          variant="secondary"
          icon="download"
          :loading="downloading"
          @click="onDownloadResume"
        >
          Скачать
        </BaseButton>
        <label v-if="canEdit" class="file__replace">
          <input type="file" accept=".pdf,.png,.jpg,.jpeg,.docx" class="visually-hidden" @change="onReplaceResume" />
          <span class="file__replace-btn"><AppIcon name="upload" :size="16" />{{ updating ? 'Загрузка…' : 'Заменить файл' }}</span>
        </label>
      </div>
    </div>
  </BaseCard>
</template>

<style scoped>
.file {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: 10px var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-m);
}

.file__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-m);
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.file__name {
  min-width: 0;
  overflow-wrap: anywhere;
  font-weight: var(--font-weight-semibold);
}

.file__actions {
  display: flex;
  gap: var(--space-s);
  margin-left: auto;
  flex: none;
}

.file__replace {
  cursor: pointer;
}

.file__replace-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 var(--space-sm);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-m);
  background: var(--color-surface);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.file__replace:hover .file__replace-btn {
  border-color: var(--color-primary);
  color: var(--color-primary-text);
}

.file__replace:focus-within .file__replace-btn {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
