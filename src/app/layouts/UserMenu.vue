<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { AppIcon } from '@/shared/ui'

/** Profile button in the app bar with a dropdown: «Профиль», «Выйти». Closes on outside click and Escape. */
const { name, roleLine } = defineProps<{
  name: string
  roleLine: string
}>()

const emit = defineEmits<{ logout: [] }>()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const menuId = useId()

const initials = computed(() =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join(''),
)

function onDocumentClick(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

watch(open, (isOpen) => {
  if (isOpen) {
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onKeydown)
  } else {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="root" class="user">
    <button
      type="button"
      class="user__button"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="menuId"
      @click="open = !open"
    >
      <span class="user__avatar" aria-hidden="true">{{ initials }}</span>
      <span class="user__text">
        <span class="user__name">{{ name }}</span>
        <span class="user__role">{{ roleLine }}</span>
      </span>
      <AppIcon :name="open ? 'chevronUp' : 'chevronDown'" :size="16" />
    </button>

    <Transition name="menu">
      <div v-if="open" :id="menuId" class="menu" role="menu">
        <RouterLink class="menu__item" role="menuitem" :to="{ name: 'profile' }" @click="open = false">
          <AppIcon name="user" />Профиль
        </RouterLink>
        <div class="menu__sep" role="separator" />
        <button type="button" class="menu__item menu__item--danger" role="menuitem" @click="emit('logout')">
          <AppIcon name="logout" />Выйти
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.user {
  position: relative;
}

.user__button {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: var(--space-xs) 6px var(--space-xs) var(--space-xs);
  border: 0;
  border-radius: var(--radius-m);
  background: none;
  color: var(--color-icon);
  text-align: left;
  cursor: pointer;
}

.user__button:hover {
  background: var(--color-surface-hover);
}

.user__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
  font: var(--font-weight-bold) var(--font-size-s) / 1 var(--font-display);
}

.user__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.user__name {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-xs);
}

.user__role {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  line-height: 16px;
}

.menu {
  position: absolute;
  top: calc(100% + var(--space-xs));
  right: 0;
  z-index: var(--z-dropdown);
  min-width: 220px;
  padding: var(--space-xs);
  background: var(--color-surface);
  border-radius: var(--radius-m);
  box-shadow: var(--shadow-dropdown);
}

.menu__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 36px;
  padding: 0 var(--space-sm);
  border: 0;
  border-radius: var(--radius-xs);
  background: none;
  color: var(--color-text);
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.menu__item:hover {
  background: var(--color-surface-hover);
  text-decoration: none;
}

.menu__item--danger {
  color: var(--color-danger);
}

.menu__sep {
  height: 1px;
  margin: var(--space-xs) 0;
  background: var(--color-border);
}

.menu-enter-active,
.menu-leave-active {
  transition:
    opacity var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 1100px) {
  .user__text {
    display: none;
  }
}
</style>
