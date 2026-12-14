<script setup lang="ts">
import { computed } from 'vue'
import { BaseButton, EmptyState } from '@/shared/ui'
import { useSession } from '@/features/auth/useSession'
import { homeRoute } from '@/app/navigation'

const { person } = useSession()
const home = computed(() => homeRoute(person.value?.role))
</script>

<template>
  <div class="page">
    <EmptyState
      title="404 — Страница не найдена"
      description="Возможно, ссылка устарела или страница была перемещена."
    >
      <template #actions>
        <BaseButton variant="primary" :to="home">На главную</BaseButton>
      </template>
    </EmptyState>
  </div>
</template>
