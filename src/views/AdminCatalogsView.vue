<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError } from '@/api/http'
import type { Company, Language, Skill } from '@/api/types'
import BannerList from '@/components/BannerList.vue'
import { BaseButton, BaseCard, BaseInput, BaseModal, BaseTextarea, ConfirmModal, EmptyState } from '@/components/ui'
import { useBanners } from '@/composables/useBanners'
import {
  useCompanies,
  useCreateCompany,
  useCreateLanguage,
  useCreateSkill,
  useDeleteCompany,
  useDeleteLanguage,
  useDeleteSkill,
  useSkills,
  useUpdateCompany,
  useUpdateLanguage,
  useUpdateSkill,
} from '@/composables/useCatalogs'
import { useLanguages } from '@/composables/useInterviews'
import { formatDate } from '@/utils/format'

const { tab = 'companies' } = defineProps<{
  tab?: 'companies' | 'skills' | 'languages'
}>()

const { banners, show, dismiss } = useBanners()

const companiesQuery = useCompanies({ size: 100, sort: 'name', order: 'asc' })
const skillsQuery = useSkills()
const languagesQuery = useLanguages()

const companies = computed(() => companiesQuery.data.value?.content ?? [])
const skills = computed(() => skillsQuery.data.value ?? [])
const languages = computed(() => languagesQuery.data.value ?? [])

const createCompanyMutation = useCreateCompany()
const updateCompanyMutation = useUpdateCompany()
const deleteCompanyMutation = useDeleteCompany()

const createSkillMutation = useCreateSkill()
const updateSkillMutation = useUpdateSkill()
const deleteSkillMutation = useDeleteSkill()

const createLanguageMutation = useCreateLanguage()
const updateLanguageMutation = useUpdateLanguage()
const deleteLanguageMutation = useDeleteLanguage()

// Company modal
const companyModalOpen = ref(false)
const editingCompany = ref<Company | null>(null)
const companyName = ref('')
const companyToDelete = ref<Company | null>(null)
const deleteCompanyModalOpen = computed({
  get: () => companyToDelete.value !== null,
  set: (v: boolean) => {
    if (!v) companyToDelete.value = null
  },
})

// Skill modal
const skillModalOpen = ref(false)
const editingSkill = ref<Skill | null>(null)
const skillName = ref('')
const skillDescription = ref('')
const skillToDelete = ref<Skill | null>(null)
const deleteSkillModalOpen = computed({
  get: () => skillToDelete.value !== null,
  set: (v: boolean) => {
    if (!v) skillToDelete.value = null
  },
})

// Language modal
const languageModalOpen = ref(false)
const editingLanguage = ref<Language | null>(null)
const langName = ref('')
const langVersion = ref('')
const langFilename = ref('')
const langCompile = ref('')
const langRun = ref('')
const languageToDelete = ref<Language | null>(null)
const deleteLanguageModalOpen = computed({
  get: () => languageToDelete.value !== null,
  set: (v: boolean) => {
    if (!v) languageToDelete.value = null
  },
})

const savingCompany = computed(() => createCompanyMutation.isPending.value || updateCompanyMutation.isPending.value)
const deletingCompany = computed(() => deleteCompanyMutation.isPending.value)
const savingSkill = computed(() => createSkillMutation.isPending.value || updateSkillMutation.isPending.value)
const deletingSkill = computed(() => deleteSkillMutation.isPending.value)
const savingLanguage = computed(() => createLanguageMutation.isPending.value || updateLanguageMutation.isPending.value)
const deletingLanguage = computed(() => deleteLanguageMutation.isPending.value)

function openCreateCompany() {
  editingCompany.value = null
  companyName.value = ''
  companyModalOpen.value = true
}

function openEditCompany(company: Company) {
  editingCompany.value = company
  companyName.value = company.name
  companyModalOpen.value = true
}

async function saveCompany() {
  if (!companyName.value.trim()) return
  try {
    if (editingCompany.value) {
      await updateCompanyMutation.mutateAsync({ companyId: editingCompany.value.id, name: companyName.value.trim() })
      show('success', 'Компания обновлена')
    } else {
      await createCompanyMutation.mutateAsync(companyName.value.trim())
      show('success', 'Компания создана')
    }
    companyModalOpen.value = false
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить компанию')
  }
}

async function confirmDeleteCompany() {
  if (!companyToDelete.value) return
  try {
    await deleteCompanyMutation.mutateAsync(companyToDelete.value.id)
    show('success', `Компания «${companyToDelete.value.name}» удалена`)
    companyToDelete.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить компанию')
  }
}

function openCreateSkill() {
  editingSkill.value = null
  skillName.value = ''
  skillDescription.value = ''
  skillModalOpen.value = true
}

function openEditSkill(skill: Skill) {
  editingSkill.value = skill
  skillName.value = skill.name
  skillDescription.value = skill.description ?? ''
  skillModalOpen.value = true
}

async function saveSkill() {
  if (!skillName.value.trim()) return
  const body = { name: skillName.value.trim(), description: skillDescription.value.trim() || null }
  try {
    if (editingSkill.value) {
      await updateSkillMutation.mutateAsync({ skillId: editingSkill.value.id, body })
      show('success', 'Навык обновлён')
    } else {
      await createSkillMutation.mutateAsync(body)
      show('success', 'Навык создан')
    }
    skillModalOpen.value = false
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить навык')
  }
}

async function confirmDeleteSkill() {
  if (!skillToDelete.value) return
  try {
    await deleteSkillMutation.mutateAsync(skillToDelete.value.id)
    show('success', `Навык «${skillToDelete.value.name}» удалён`)
    skillToDelete.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить навык')
  }
}

function openCreateLanguage() {
  editingLanguage.value = null
  langName.value = ''
  langVersion.value = ''
  langFilename.value = ''
  langCompile.value = ''
  langRun.value = ''
  languageModalOpen.value = true
}

function openEditLanguage(language: Language) {
  editingLanguage.value = language
  langName.value = language.name
  langVersion.value = language.version
  langFilename.value = language.sourceFilename ?? ''
  langCompile.value = language.compileCommand ?? ''
  langRun.value = language.runCommand ?? ''
  languageModalOpen.value = true
}

async function saveLanguage() {
  if (!langName.value.trim() || !langVersion.value.trim() || !langFilename.value.trim() || !langRun.value.trim()) return
  const body = {
    name: langName.value.trim(),
    version: langVersion.value.trim(),
    sourceFilename: langFilename.value.trim(),
    compileCommand: langCompile.value.trim() || null,
    runCommand: langRun.value.trim(),
  }
  try {
    if (editingLanguage.value) {
      await updateLanguageMutation.mutateAsync({ languageId: editingLanguage.value.id, body })
      show('success', 'Язык обновлён')
    } else {
      await createLanguageMutation.mutateAsync(body)
      show('success', 'Язык добавлен')
    }
    languageModalOpen.value = false
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось сохранить язык')
  }
}

async function confirmDeleteLanguage() {
  if (!languageToDelete.value) return
  try {
    await deleteLanguageMutation.mutateAsync(languageToDelete.value.id)
    show('success', `Язык «${languageToDelete.value.name}» удалён`)
    languageToDelete.value = null
  } catch (e) {
    show('danger', e instanceof ApiError ? e.message : 'Не удалось удалить язык')
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1>Справочники администратора</h1>
      <BaseButton v-if="tab === 'companies'" variant="primary" @click="openCreateCompany">Добавить компанию</BaseButton>
      <BaseButton v-else-if="tab === 'skills'" variant="primary" @click="openCreateSkill">Добавить навык</BaseButton>
      <BaseButton v-else variant="primary" @click="openCreateLanguage">Добавить язык</BaseButton>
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

    <BannerList :banners="banners" @dismiss="dismiss" />

    <template v-if="tab === 'companies'">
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
                  <BaseButton size="sm" variant="secondary" @click="openEditCompany(company)">Изменить</BaseButton>
                  <BaseButton size="sm" variant="danger" @click="companyToDelete = company">Удалить</BaseButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </BaseCard>
    </template>

    <template v-else-if="tab === 'skills'">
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
                  <BaseButton size="sm" variant="secondary" @click="openEditSkill(skill)">Изменить</BaseButton>
                  <BaseButton size="sm" variant="danger" @click="skillToDelete = skill">Удалить</BaseButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </BaseCard>
    </template>

    <template v-else>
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
                  <BaseButton size="sm" variant="secondary" @click="openEditLanguage(language)">Изменить</BaseButton>
                  <BaseButton size="sm" variant="danger" @click="languageToDelete = language">Удалить</BaseButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </BaseCard>
    </template>

    <BaseModal v-model:open="companyModalOpen" :title="editingCompany ? 'Редактировать компанию' : 'Новая компания'" size="sm">
      <form id="company-form" class="stack" @submit.prevent="saveCompany">
        <BaseInput v-model="companyName" label="Название компании" placeholder="ITMO Tech" required />
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="savingCompany" @click="companyModalOpen = false">Отмена</BaseButton>
        <BaseButton variant="primary" type="submit" form="company-form" :loading="savingCompany">Сохранить</BaseButton>
      </template>
    </BaseModal>

    <ConfirmModal
      v-model:open="deleteCompanyModalOpen"
      title="Удалить компанию?"
      :message="companyToDelete ? `Компания «${companyToDelete.name}» будет удалена.` : undefined"
      confirm-label="Удалить"
      danger
      :loading="deletingCompany"
      @confirm="confirmDeleteCompany"
    />

    <BaseModal v-model:open="skillModalOpen" :title="editingSkill ? 'Редактировать навык' : 'Новый навык'" size="sm">
      <form id="skill-form" class="stack" @submit.prevent="saveSkill">
        <BaseInput v-model="skillName" label="Название навыка" placeholder="Kotlin" required />
        <BaseTextarea v-model="skillDescription" label="Описание" :rows="3" />
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="savingSkill" @click="skillModalOpen = false">Отмена</BaseButton>
        <BaseButton variant="primary" type="submit" form="skill-form" :loading="savingSkill">Сохранить</BaseButton>
      </template>
    </BaseModal>

    <ConfirmModal
      v-model:open="deleteSkillModalOpen"
      title="Удалить навык?"
      :message="skillToDelete ? `Навык «${skillToDelete.name}» будет удалён.` : undefined"
      confirm-label="Удалить"
      danger
      :loading="deletingSkill"
      @confirm="confirmDeleteSkill"
    />

    <BaseModal v-model:open="languageModalOpen" :title="editingLanguage ? 'Редактировать язык' : 'Новый язык'" size="md">
      <form id="language-form" class="stack" @submit.prevent="saveLanguage">
        <div class="lang-grid">
          <BaseInput v-model="langName" label="Название" placeholder="Python" required />
          <BaseInput v-model="langVersion" label="Версия" placeholder="3.12" required />
        </div>
        <BaseInput v-model="langFilename" label="Имя исходного файла" placeholder="main.py" mono required />
        <BaseInput v-model="langCompile" label="Команда компиляции (если нужна)" placeholder="javac Main.java" mono />
        <BaseInput v-model="langRun" label="Команда запуска" placeholder="python3 main.py" mono required />
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="savingLanguage" @click="languageModalOpen = false">Отмена</BaseButton>
        <BaseButton variant="primary" type="submit" form="language-form" :loading="savingLanguage">Сохранить</BaseButton>
      </template>
    </BaseModal>

    <ConfirmModal
      v-model:open="deleteLanguageModalOpen"
      title="Удалить язык?"
      :message="languageToDelete ? `Язык «${languageToDelete.name} ${languageToDelete.version}» будет удалён.` : undefined"
      confirm-label="Удалить"
      danger
      :loading="deletingLanguage"
      @confirm="confirmDeleteLanguage"
    />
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
