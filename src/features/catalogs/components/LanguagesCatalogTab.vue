<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCreateLanguage, useDeleteLanguage, useUpdateLanguage } from '@/features/catalogs/queries'
import type { Language } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput, BaseModal, ConfirmModal, EmptyState } from '@/shared/ui'

const { languages } = defineProps<{ languages: Language[] }>()

const { show, notifyError } = useNotifications()
const createMutation = useCreateLanguage()
const updateMutation = useUpdateLanguage()
const deleteMutation = useDeleteLanguage()

const modalOpen = ref(false)
const editing = ref<Language | null>(null)
const name = ref('')
const version = ref('')
const filename = ref('')
const compileCommand = ref('')
const runCommand = ref('')
const toDelete = ref<Language | null>(null)

const deleteModalOpen = computed({
  get: () => toDelete.value !== null,
  set: (v: boolean) => {
    if (!v) toDelete.value = null
  },
})

const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)
const deleting = computed(() => deleteMutation.isPending.value)

function openCreate() {
  editing.value = null
  name.value = ''
  version.value = ''
  filename.value = ''
  compileCommand.value = ''
  runCommand.value = ''
  modalOpen.value = true
}

function openEdit(language: Language) {
  editing.value = language
  name.value = language.name
  version.value = language.version
  filename.value = language.sourceFilename ?? ''
  compileCommand.value = language.compileCommand ?? ''
  runCommand.value = language.runCommand ?? ''
  modalOpen.value = true
}

async function save() {
  if (!name.value.trim() || !version.value.trim() || !filename.value.trim() || !runCommand.value.trim()) return
  const body = {
    name: name.value.trim(),
    version: version.value.trim(),
    sourceFilename: filename.value.trim(),
    compileCommand: compileCommand.value.trim() || null,
    runCommand: runCommand.value.trim(),
  }
  try {
    if (editing.value) {
      await updateMutation.mutateAsync({ languageId: editing.value.id, body })
      show('success', 'Язык обновлён')
    } else {
      await createMutation.mutateAsync(body)
      show('success', 'Язык добавлен')
    }
    modalOpen.value = false
  } catch (e) {
    notifyError(e, 'Не удалось сохранить язык')
  }
}

async function confirmDelete() {
  if (!toDelete.value) return
  try {
    await deleteMutation.mutateAsync(toDelete.value.id)
    show('success', `Язык «${toDelete.value.name}» удалён`)
    toDelete.value = null
  } catch (e) {
    notifyError(e, 'Не удалось удалить язык')
  }
}

defineExpose({ openCreate })
</script>

<template>
  <EmptyState v-if="!languages.length" title="Языков пока нет" />
  <BaseCard v-else padding="none" class="table-card">
    <table>
      <thead>
        <tr>
          <th>Язык</th>
          <th>Версия</th>
          <th>Файл</th>
          <th>Команда компиляции</th>
          <th>Команда запуска</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="language in languages" :key="language.id">
          <td><strong>{{ language.name }}</strong></td>
          <td>{{ language.version }}</td>
          <td class="mono muted">{{ language.sourceFilename || '—' }}</td>
          <td class="mono muted">{{ language.compileCommand || '—' }}</td>
          <td class="mono muted">{{ language.runCommand || '—' }}</td>
          <td>
            <div class="row actions">
              <BaseButton size="sm" variant="secondary" @click="openEdit(language)">Изменить</BaseButton>
              <BaseButton size="sm" variant="danger" @click="toDelete = language">Удалить</BaseButton>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </BaseCard>

  <BaseModal v-model:open="modalOpen" :title="editing ? 'Редактировать язык' : 'Новый язык'" size="md">
    <form id="language-form" class="stack" @submit.prevent="save">
      <div class="lang-grid">
        <BaseInput v-model="name" label="Название" placeholder="Python" required />
        <BaseInput v-model="version" label="Версия" placeholder="3.12" required />
      </div>
      <BaseInput v-model="filename" label="Имя исходного файла" placeholder="main.py" mono required />
      <BaseInput v-model="compileCommand" label="Команда компиляции (если нужна)" placeholder="javac Main.java" mono />
      <BaseInput v-model="runCommand" label="Команда запуска" placeholder="python3 main.py" mono required />
    </form>
    <template #footer>
      <BaseButton variant="secondary" :disabled="saving" @click="modalOpen = false">Отмена</BaseButton>
      <BaseButton variant="primary" type="submit" form="language-form" :loading="saving">Сохранить</BaseButton>
    </template>
  </BaseModal>

  <ConfirmModal
    v-model:open="deleteModalOpen"
    title="Удалить язык?"
    :message="toDelete ? `Язык «${toDelete.name} ${toDelete.version}» будет удалён.` : undefined"
    confirm-label="Удалить"
    danger
    :loading="deleting"
    @confirm="confirmDelete"
  />
</template>

<style scoped>
.table-card {
  overflow-x: auto;
}

.actions {
  justify-content: flex-end;
}

.lang-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

@media (max-width: 640px) {
  .lang-grid {
    grid-template-columns: 1fr;
  }
}
</style>
