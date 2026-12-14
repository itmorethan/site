<script setup lang="ts">
import { computed, ref } from 'vue'
import { downloadResume } from '@/features/applications/api/resumes'
import { useUpdateResume } from '@/features/applications/queries'
import { validateResumeFile } from '@/features/applications/resumeValidation'
import type { Resume } from '@/features/applications/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard } from '@/shared/ui'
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
  <BaseCard>
    <div class="section-header">
      <h2>Резюме</h2>
      <div v-if="canDownload || canEdit" class="row">
        <BaseButton v-if="canDownload" size="sm" variant="secondary" :loading="downloading" @click="onDownloadResume">
          Скачать
        </BaseButton>
        <label v-if="canEdit" class="replace-btn">
          <input type="file" accept=".pdf,.png,.jpg,.jpeg,.docx" hidden @change="onReplaceResume" />
          <span class="btn-like">{{ updating ? 'Загрузка…' : 'Заменить файл' }}</span>
        </label>
      </div>
    </div>
    <p class="secondary">{{ resume.filename }}</p>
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

.replace-btn {
  cursor: pointer;
}

.btn-like {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 12px;
  font-size: var(--font-size-s);
  font-weight: 500;
  border-radius: var(--radius-s);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
}

.btn-like:hover {
  background: var(--color-surface-subtle);
}
</style>
