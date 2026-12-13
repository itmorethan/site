<script setup lang="ts">
import { computed } from 'vue'
import { BaseButton, EmptyState } from '@/components/ui'
import { useSession } from '@/composables/useSession'
import { homeRoute } from '@/navigation'

const { person } = useSession()
const home = computed(() => homeRoute(person.value?.role))
</script>

<template>
  <div class="page">
    <EmptyState
      tone="danger"
      title="403 — Доступ запрещён"
      description="У вашей роли нет прав для просмотра этой страницы."
    >
      <template #actions>
        <BaseButton variant="primary" :to="home">На главную</BaseButton>
      </template>
    </EmptyState>
  </div>
</template>
