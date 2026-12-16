<script setup lang="ts">
import { computed } from 'vue'
import { BaseButton, EmptyState, PageHeader } from '@/shared/ui'
import { homeRoute, stubSections, type StubSection } from '@/app/navigation'
import { useSession } from '@/features/auth/useSession'

/** Placeholder for SRS sections that have no screen yet. Says what the section will do, offers a way back. */
const { section } = defineProps<{ section: string }>()

const { person } = useSession()

const meta = computed(() =>
  section in stubSections ? stubSections[section as StubSection] : null,
)
</script>

<template>
  <div class="page">
    <template v-if="meta">
      <PageHeader :title="meta.title" subtitle="Раздел запланирован и появится в одной из следующих версий." />
      <EmptyState :icon="meta.icon" title="Раздел в разработке" :description="meta.description">
        <template #actions>
          <BaseButton variant="secondary" icon="arrowLeft" :to="homeRoute(person?.role)">На главную</BaseButton>
        </template>
      </EmptyState>
    </template>
    <EmptyState v-else title="Раздел не найден" description="Такого раздела нет. Проверьте адрес или вернитесь на главную.">
      <template #actions>
        <BaseButton variant="secondary" icon="arrowLeft" :to="homeRoute(person?.role)">На главную</BaseButton>
      </template>
    </EmptyState>
  </div>
</template>
