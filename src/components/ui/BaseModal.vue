<script lang="ts">
let openModalCount = 0
let previousBodyOverflow = ''
</script>

<script setup lang="ts">
import { watch } from 'vue'

const open = defineModel<boolean>('open', { default: false })

const { title = undefined, size = 'md' } = defineProps<{
  title?: string
  size?: 'sm' | 'md' | 'lg'
}>()

watch(
  open,
  (isOpen, _, onCleanup) => {
    if (!isOpen) return
    if (openModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    openModalCount += 1

    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') open.value = false
    }
    window.addEventListener('keydown', onKeydown)

    onCleanup(() => {
      window.removeEventListener('keydown', onKeydown)
      openModalCount = Math.max(0, openModalCount - 1)
      if (openModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow
      }
    })
  },
  { immediate: true },
)
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="ui-modal-backdrop" role="dialog" aria-modal="true" @click.self="open = false">
      <div class="ui-modal" :data-size="size">
        <header v-if="title || $slots.header" class="ui-modal__header">
          <slot name="header">
            <h2 class="ui-modal__title">{{ title }}</h2>
          </slot>
          <button type="button" class="ui-modal__close" aria-label="Закрыть" @click="open = false">✕</button>
        </header>

        <div class="ui-modal__body">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="ui-modal__footer">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.ui-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-m);
  background: var(--color-overlay);
}

.ui-modal {
  width: 100%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-l);
  box-shadow: var(--shadow-modal);
  overflow: hidden;
}

.ui-modal[data-size='sm'] {
  max-width: 440px;
}

.ui-modal[data-size='md'] {
  max-width: 640px;
}

.ui-modal[data-size='lg'] {
  max-width: 900px;
}

.ui-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-m);
  padding: var(--space-m) var(--space-l);
  border-bottom: 1px solid var(--color-border);
}

.ui-modal__title {
  margin: 0;
  font-size: var(--font-size-l);
}

.ui-modal__close {
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 18px;
  cursor: pointer;
  padding: var(--space-xs);
  border-radius: var(--radius-s);
  line-height: 1;
}

.ui-modal__close:hover {
  background: var(--color-surface-subtle);
  color: var(--color-text);
}

.ui-modal__body {
  padding: var(--space-l);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ui-modal__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-s);
  padding: var(--space-m) var(--space-l);
  border-top: 1px solid var(--color-border);
}
</style>
