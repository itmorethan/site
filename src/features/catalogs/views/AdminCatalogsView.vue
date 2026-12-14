<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import CompaniesCatalogTab from '@/features/catalogs/components/CompaniesCatalogTab.vue'
import LanguagesCatalogTab from '@/features/catalogs/components/LanguagesCatalogTab.vue'
import SkillsCatalogTab from '@/features/catalogs/components/SkillsCatalogTab.vue'
import { useCompanies, useLanguages, useSkills } from '@/features/catalogs/queries'
import { BaseButton } from '@/shared/ui'

const { tab = 'companies' } = defineProps<{
  tab?: 'companies' | 'skills' | 'languages'
}>()

const companiesQuery = useCompanies({ size: 100, sort: 'name', order: 'asc' })
const skillsQuery = useSkills()
const languagesQuery = useLanguages()

const companies = computed(() => companiesQuery.data.value?.content ?? [])
const skills = computed(() => skillsQuery.data.value ?? [])
const languages = computed(() => languagesQuery.data.value ?? [])

const companiesTab = useTemplateRef('companiesTab')
const skillsTab = useTemplateRef('skillsTab')
const languagesTab = useTemplateRef('languagesTab')
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Справочники администратора</h1>
      <BaseButton v-if="tab === 'companies'" variant="primary" @click="companiesTab?.openCreate()">
        Добавить компанию
      </BaseButton>
      <BaseButton v-else-if="tab === 'skills'" variant="primary" @click="skillsTab?.openCreate()">
        Добавить навык
      </BaseButton>
      <BaseButton v-else variant="primary" @click="languagesTab?.openCreate()">
        Добавить язык
      </BaseButton>
    </div>

    <nav class="tabs" aria-label="Справочники">
      <RouterLink class="tab-link" :class="{ 'tab-link--active': tab === 'companies' }" :to="{ name: 'admin-companies' }">
        Компании ({{ companies.length }})
      </RouterLink>
      <RouterLink class="tab-link" :class="{ 'tab-link--active': tab === 'skills' }" :to="{ name: 'admin-skills' }">
        Навыки ({{ skills.length }})
      </RouterLink>
      <RouterLink class="tab-link" :class="{ 'tab-link--active': tab === 'languages' }" :to="{ name: 'admin-languages' }">
        Языки ({{ languages.length }})
      </RouterLink>
    </nav>

    <CompaniesCatalogTab v-if="tab === 'companies'" ref="companiesTab" :companies="companies" />
    <SkillsCatalogTab v-else-if="tab === 'skills'" ref="skillsTab" :skills="skills" />
    <LanguagesCatalogTab v-else ref="languagesTab" :languages="languages" />
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: var(--space-s);
  flex-wrap: wrap;
  margin-bottom: var(--space-l);
}

.tab-link {
  padding: 8px 16px;
  border-radius: var(--radius-m);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-s);
  font-weight: 500;
  text-decoration: none;
}

.tab-link:hover {
  background: var(--color-surface-subtle);
  text-decoration: none;
}

.tab-link--active {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 600;
}
</style>
