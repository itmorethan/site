<script setup lang="ts">
/**
 * Block: the basic unit of a page — white surface, 1px hairline, 6px radius, no shadow.
 * With `title` (or the #header slot) it gets a head row with a divider; #actions sits on the right of the head.
 * Never nest blocks: separate groups inside a block with dividers (`<BaseCard>` → `.ui-card__section`).
 */
const {
  title = undefined,
  meta = undefined,
  padding = 'md',
  interactive = false,
  tag = 'div',
} = defineProps<{
  title?: string
  /** Small secondary text on the right of the head (date, counts). */
  meta?: string
  padding?: 'none' | 'sm' | 'md' | 'lg'
  /** Whole block is clickable/hoverable: border turns blue on hover. */
  interactive?: boolean
  tag?: 'div' | 'section' | 'article' | 'aside'
}>()
</script>

<template>
  <component
    :is="tag"
    class="ui-card"
    :data-padding="padding"
    :data-headed="Boolean(title || $slots.header) || undefined"
    :data-interactive="interactive || undefined"
  >
    <header v-if="title || $slots.header" class="ui-card__head">
      <slot name="header">
        <h2 class="ui-card__title">{{ title }}</h2>
      </slot>
      <div v-if="meta || $slots.actions" class="ui-card__aside">
        <span v-if="meta" class="ui-card__meta">{{ meta }}</span>
        <slot name="actions" />
      </div>
    </header>
    <div v-if="title || $slots.header" class="ui-card__body">
      <slot />
    </div>
    <slot v-else />
    <footer v-if="$slots.footer" class="ui-card__foot">
      <slot name="footer" />
    </footer>
  </component>
</template>

<style scoped>
.ui-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-m);
  transition: border-color var(--duration-fast) var(--ease-out);
}

.ui-card:not([data-headed])[data-padding='sm'],
.ui-card[data-headed] .ui-card__body {
  padding: var(--space-m) var(--space-ml);
}

.ui-card:not([data-headed])[data-padding='md'] {
  padding: var(--space-ml);
}

.ui-card:not([data-headed])[data-padding='lg'] {
  padding: var(--space-l);
}

.ui-card[data-headed][data-padding='none'] .ui-card__body {
  padding: 0;
}

.ui-card[data-headed][data-padding='lg'] .ui-card__body {
  padding: var(--space-ml) var(--space-l);
}

.ui-card[data-interactive='true']:hover {
  border-color: var(--color-primary);
}

.ui-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-m);
  min-height: 53px;
  padding: var(--space-sm) var(--space-ml);
  border-bottom: 1px solid var(--color-border);
}

.ui-card__title {
  font: var(--font-weight-semibold) var(--font-size-l) / var(--line-height-l) var(--font-display);
  margin: 0;
}

.ui-card__aside {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  flex: none;
}

.ui-card__meta {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-muted);
}

.ui-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-m) var(--space-ml);
  border-top: 1px solid var(--color-border);
}

/* A divided group inside a block (use instead of a nested card). */
:slotted(.ui-card__section) {
  padding: var(--space-m) var(--space-ml);
  border-top: 1px solid var(--color-border);
}
</style>
