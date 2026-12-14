<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCreateCompany, useDeleteCompany, useUpdateCompany } from '@/features/catalogs/queries'
import type { Company } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, BaseInput, BaseModal, ConfirmModal, EmptyState } from '@/shared/ui'
import { formatDate } from '@/shared/utils/format'

const { companies } = defineProps<{ companies: Company[] }>()

const { show, notifyError } = useNotifications()
const createMutation = useCreateCompany()
const updateMutation = useUpdateCompany()
const deleteMutation = useDeleteCompany()

const modalOpen = ref(false)
const editing = ref<Company | null>(null)
const name = ref('')
const toDelete = ref<Company | null>(null)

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
  modalOpen.value = true
}

function openEdit(company: Company) {
  editing.value = company
  name.value = company.name
  modalOpen.value = true
}

async function save() {
  if (!name.value.trim()) return
  try {
    if (editing.value) {
      await updateMutation.mutateAsync({ companyId: editing.value.id, name: name.value.trim() })
      show('success', 'Компания обновлена')
    } else {
      await createMutation.mutateAsync(name.value.trim())
      show('success', 'Компания создана')
    }
    modalOpen.value = false
  } catch (e) {
    notifyError(e, 'Не удалось сохранить компанию')
  }
}

async function confirmDelete() {
  if (!toDelete.value) return
  try {
    await deleteMutation.mutateAsync(toDelete.value.id)
    show('success', `Компания «${toDelete.value.name}» удалена`)
    toDelete.value = null
  } catch (e) {
    notifyError(e, 'Не удалось удалить компанию')
  }
}

defineExpose({ openCreate })
</script>

<template>
  <EmptyState v-if="!companies.length" title="Компаний пока нет" />
  <BaseCard v-else padding="none" class="table-card">
    <table>
      <thead>
        <tr>
          <th>Название</th>
          <th>Дата создания</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="company in companies" :key="company.id">
          <td><strong>{{ company.name }}</strong></td>
          <td class="muted">{{ formatDate(company.creationDate) }}</td>
          <td>
            <div class="row actions">
              <BaseButton size="sm" variant="secondary" @click="openEdit(company)">Изменить</BaseButton>
              <BaseButton size="sm" variant="danger" @click="toDelete = company">Удалить</BaseButton>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </BaseCard>

  <BaseModal v-model:open="modalOpen" :title="editing ? 'Редактировать компанию' : 'Новая компания'" size="sm">
    <form id="company-form" class="stack" @submit.prevent="save">
      <BaseInput v-model="name" label="Название компании" placeholder="ITMO Tech" required />
    </form>
    <template #footer>
      <BaseButton variant="secondary" :disabled="saving" @click="modalOpen = false">Отмена</BaseButton>
      <BaseButton variant="primary" type="submit" form="company-form" :loading="saving">Сохранить</BaseButton>
    </template>
  </BaseModal>

  <ConfirmModal
    v-model:open="deleteModalOpen"
    title="Удалить компанию?"
    :message="toDelete ? `Компания «${toDelete.name}» будет удалена.` : undefined"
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
