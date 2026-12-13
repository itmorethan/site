<script setup lang="ts">
import BaseButton from './BaseButton.vue'
import BaseModal from './BaseModal.vue'

const open = defineModel<boolean>('open', { default: false })

const {
  title,
  message = undefined,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  danger = false,
  loading = false,
} = defineProps<{
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  loading?: boolean
}>()

const emit = defineEmits<{
  confirm: []
}>()
</script>

<template>
  <BaseModal v-model:open="open" :title="title" size="sm">
    <p v-if="message" class="secondary">{{ message }}</p>
    <slot />
    <template #footer>
      <BaseButton variant="secondary" :disabled="loading" @click="open = false">{{ cancelLabel }}</BaseButton>
      <BaseButton :variant="danger ? 'danger' : 'primary'" :loading="loading" @click="emit('confirm')">
        {{ confirmLabel }}
      </BaseButton>
    </template>
  </BaseModal>
</template>
