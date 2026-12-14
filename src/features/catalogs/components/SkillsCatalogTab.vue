<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCreateSkill, useDeleteSkill, useUpdateSkill } from '@/features/catalogs/queries'
import type { Skill } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput, BaseModal, BaseTextarea, ConfirmModal, EmptyState } from '@/shared/ui'

const { skills } = defineProps<{ skills: Skill[] }>()

const { show, notifyError } = useNotifications()
const createMutation = useCreateSkill()
const updateMutation = useUpdateSkill()
const deleteMutation = useDeleteSkill()

const modalOpen = ref(false)
const editing = ref<Skill | null>(null)
const name = ref('')
const description = ref('')
const toDelete = ref<Skill | null>(null)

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
  description.value = ''
  modalOpen.value = true
}

function openEdit(skill: Skill) {
  editing.value = skill
  name.value = skill.name
  description.value = skill.description ?? ''
  modalOpen.value = true
}

async function save() {
  if (!name.value.trim()) return
  const body = { name: name.value.trim(), description: description.value.trim() || null }
  try {
    if (editing.value) {
      await updateMutation.mutateAsync({ skillId: editing.value.id, body })
      show('success', 'Навык обновлён')
    } else {
      await createMutation.mutateAsync(body)
      show('success', 'Навык создан')
    }
    modalOpen.value = false
  } catch (e) {
    notifyError(e, 'Не удалось сохранить навык')
  }
}

async function confirmDelete() {
  if (!toDelete.value) return
  try {
    await deleteMutation.mutateAsync(toDelete.value.id)
    show('success', `Навык «${toDelete.value.name}» удалён`)
    toDelete.value = null
  } catch (e) {
    notifyError(e, 'Не удалось удалить навык')
  }
}

defineExpose({ openCreate })
</script>

<template>
  <EmptyState v-if="!skills.length" title="Навыков пока нет" />
  <BaseCard v-else padding="none" class="table-card">
    <table>
      <thead>
        <tr>
          <th>Название</th>
          <th>Описание</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="skill in skills" :key="skill.id">
          <td><strong>{{ skill.name }}</strong></td>
          <td class="muted">{{ skill.description || '—' }}</td>
          <td>
            <div class="row actions">
              <BaseButton size="sm" variant="secondary" @click="openEdit(skill)">Изменить</BaseButton>
              <BaseButton size="sm" variant="danger" @click="toDelete = skill">Удалить</BaseButton>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </BaseCard>

  <BaseModal v-model:open="modalOpen" :title="editing ? 'Редактировать навык' : 'Новый навык'" size="sm">
    <form id="skill-form" class="stack" @submit.prevent="save">
      <BaseInput v-model="name" label="Название навыка" placeholder="Kotlin" required />
      <BaseTextarea v-model="description" label="Описание" :rows="3" />
    </form>
    <template #footer>
      <BaseButton variant="secondary" :disabled="saving" @click="modalOpen = false">Отмена</BaseButton>
      <BaseButton variant="primary" type="submit" form="skill-form" :loading="saving">Сохранить</BaseButton>
    </template>
  </BaseModal>

  <ConfirmModal
    v-model:open="deleteModalOpen"
    title="Удалить навык?"
    :message="toDelete ? `Навык «${toDelete.name}» будет удалён.` : undefined"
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
</style>
