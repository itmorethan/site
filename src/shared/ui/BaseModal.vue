<script lang="ts">
let openModalCount = 0
let previousBodyOverflow = ''
</script>

<script setup lang="ts">
import { useId, watch } from 'vue'
import IconButton from './IconButton.vue'

const open = defineModel<boolean>('open', { default: false })

/**
 * Use a modal only for tasks that need interruption or protected focus: confirmations, destructive actions,
 * short forms tied to one record. Everything else belongs on the page or in the side panel.
 * Footer convention: optional tertiary link on the left (`.ui-modal__footer-start`), «Отмена» + main action on the right.
 */
const { title = undefined, size = 'md' } = defineProps<{
  title?: string
  /** sm 400px · md 560px · lg 800px */
  size?: 'sm' | 'md' | 'lg'
}>()

const titleId = useId()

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
    <Transition name="ui-modal">
      <div v-if="open" class="ui-modal-backdrop" @click.self="open = false">
        <div
          class="ui-modal"
          :data-size="size"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title || $slots.header ? titleId : undefined"
        >
          <header v-if="title || $slots.header" class="ui-modal__header">
            <div :id="titleId" class="ui-modal__heading">
              <slot name="header">
                <h2 class="ui-modal__title">{{ title }}</h2>
              </slot>
            </div>
            <IconButton icon="x" label="Закрыть" @click="open = false" />
          </header>

          <div class="ui-modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="ui-modal__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.ui-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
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
  border-radius: var(--radius-l);
  box-shadow: var(--shadow-modal);
  overflow: hidden;
}

.ui-modal[data-size='sm'] {
  max-width: 400px;
}

.ui-modal[data-size='md'] {
  max-width: 560px;
}

.ui-modal[data-size='lg'] {
  max-width: 800px;
}

.ui-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-m);
  padding: var(--space-ml) var(--space-s) var(--space-ml) var(--space-l);
  border-bottom: 1px solid var(--color-border);
}

.ui-modal__heading {
  min-width: 0;
}

.ui-modal__title {
  margin: 0;
  font: var(--font-weight-bold) var(--font-size-2xl) / var(--line-height-2xl) var(--font-display);
  letter-spacing: -0.01em;
}

.ui-modal__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
  padding: var(--space-ml) var(--space-l);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ui-modal__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-s);
  padding: var(--space-m) var(--space-l);
  border-top: 1px solid var(--color-border);
}

.ui-modal__footer :slotted(.ui-modal__footer-start) {
  margin-right: auto;
}

.ui-modal-enter-active,
.ui-modal-leave-active {
  transition: opacity var(--duration) var(--ease-out);
}

.ui-modal-enter-active .ui-modal,
.ui-modal-leave-active .ui-modal {
  transition: transform var(--duration) var(--ease-out);
}

.ui-modal-enter-from,
.ui-modal-leave-to {
  opacity: 0;
}

.ui-modal-enter-from .ui-modal,
.ui-modal-leave-to .ui-modal {
  transform: translateY(8px) scale(0.98);
}
</style>
