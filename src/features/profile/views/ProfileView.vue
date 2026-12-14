<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { roleDisplayLabel } from '@/app/navigation'
import { can } from '@/app/permissions'
import { useCandidateDocuments } from '@/features/applications/useCandidateDocuments'
import { useSession } from '@/features/auth/useSession'
import CandidateFormsTab from '@/features/profile/components/CandidateFormsTab.vue'
import CandidateResumesTab from '@/features/profile/components/CandidateResumesTab.vue'
import ProfileInfoCard from '@/features/profile/components/ProfileInfoCard.vue'
import ProfilePasswordCard from '@/features/profile/components/ProfilePasswordCard.vue'
import { useDeleteAccount } from '@/features/profile/queries'
import { useNotifications } from '@/shared/composables/useNotifications'
import { BaseButton, BaseCard, ConfirmModal, StatusBadge } from '@/shared/ui'

type ProfileTab = 'profile' | 'resumes' | 'forms'

const route = useRoute()
const router = useRouter()
const { person } = useSession()
const { notifyError } = useNotifications()
const deleteAccountMutation = useDeleteAccount()

const isCandidate = computed(() => can.isCandidate(person.value))
const canDeleteAccount = computed(() => can.deleteOwnAccount(person.value))
const deleting = computed(() => deleteAccountMutation.isPending.value)
const deleteModalOpen = ref(false)

const { resumes, forms } = useCandidateDocuments()

const activeTab = computed<ProfileTab>(() => {
  if (!isCandidate.value) return 'profile'
  const raw = route.query.tab
  if (raw === 'resumes' || raw === 'forms') return raw
  return 'profile'
})

function selectTab(tab: ProfileTab) {
  void router.replace({ query: tab === 'profile' ? {} : { tab } })
}

async function confirmDelete() {
  try {
    await deleteAccountMutation.mutateAsync()
    deleteModalOpen.value = false
    await router.replace({ name: 'login' })
  } catch (e) {
    notifyError(e, 'Не удалось удалить аккаунт')
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1>Личный кабинет</h1>
        <div v-if="person" class="row profile-meta">
          <StatusBadge tone="info" :label="roleDisplayLabel[person.role]" />
          <span v-if="person.company" class="muted">Компания: {{ person.company.name }}</span>
          <span v-if="person.team" class="muted">Команда: {{ person.team.name }}</span>
        </div>
      </div>
    </div>

    <div v-if="isCandidate" class="tabs" role="tablist" aria-label="Разделы личного кабинета">
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :data-active="activeTab === 'profile'"
        :aria-selected="activeTab === 'profile'"
        @click="selectTab('profile')"
      >
        Профиль
      </button>
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :data-active="activeTab === 'resumes'"
        :aria-selected="activeTab === 'resumes'"
        @click="selectTab('resumes')"
      >
        Мои резюме
        <span v-if="resumes.length" class="tab-btn__count">{{ resumes.length }}</span>
      </button>
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :data-active="activeTab === 'forms'"
        :aria-selected="activeTab === 'forms'"
        @click="selectTab('forms')"
      >
        Мои анкеты
        <span v-if="forms.length" class="tab-btn__count">{{ forms.length }}</span>
      </button>
    </div>

    <div v-if="activeTab === 'profile'" class="profile-grid">
      <ProfileInfoCard />

      <div class="stack">
        <ProfilePasswordCard />

        <BaseCard v-if="canDeleteAccount" class="danger-card">
          <h2>Удаление аккаунта</h2>
          <p class="secondary">
            Это действие необратимо: учётная запись будет удалена, а текущая сессия завершена.
          </p>
          <div class="row">
            <BaseButton variant="danger" @click="deleteModalOpen = true">Удалить аккаунт</BaseButton>
          </div>
        </BaseCard>
      </div>
    </div>

    <CandidateResumesTab v-else-if="activeTab === 'resumes'" />
    <CandidateFormsTab v-else-if="activeTab === 'forms'" />

    <ConfirmModal
      v-model:open="deleteModalOpen"
      title="Удалить аккаунт?"
      message="Вы уверены, что хотите навсегда удалить свой аккаунт? Отменить это действие будет невозможно."
      confirm-label="Удалить навсегда"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.profile-meta {
  margin-top: var(--space-s);
}

.tabs {
  display: flex;
  gap: var(--space-s);
  flex-wrap: wrap;
  margin-bottom: var(--space-l);
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font: inherit;
  padding: 8px 16px;
  border-radius: var(--radius-m);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-s);
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.tab-btn:hover {
  background: var(--color-surface-subtle);
}

.tab-btn[data-active='true'] {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 600;
}

.tab-btn__count {
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-subtle);
  font-size: var(--font-size-xs);
  font-weight: 600;
}

.tab-btn[data-active='true'] .tab-btn__count {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-l);
  align-items: start;
}

.danger-card {
  border-color: var(--color-danger-soft);
}

@media (max-width: 820px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
