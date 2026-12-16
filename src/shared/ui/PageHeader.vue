<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

/**
 * Page head: optional breadcrumbs, H1 (one per screen), subtitle, actions on the right.
 * In a two-column page put it at the top of `.work__main`, so the side panel starts right under the app bar.
 */
export interface Crumb {
  label: string
  to?: RouteLocationRaw
}

const { title, subtitle = undefined, crumbs = undefined } = defineProps<{
  title: string
  subtitle?: string
  crumbs?: Crumb[]
}>()
</script>

<template>
  <div class="ui-page-head">
    <div class="ui-page-head__text">
      <nav v-if="crumbs?.length" class="ui-page-head__crumbs" aria-label="Путь">
        <template v-for="(crumb, index) in crumbs" :key="index">
          <RouterLink v-if="crumb.to" :to="crumb.to">{{ crumb.label }}</RouterLink>
          <span v-else aria-current="page">{{ crumb.label }}</span>
          <span v-if="index < crumbs.length - 1" aria-hidden="true">/</span>
        </template>
      </nav>
      <h1>{{ title }}<slot name="title-after" /></h1>
      <p v-if="subtitle || $slots.subtitle" class="ui-page-head__subtitle">
        <slot name="subtitle">{{ subtitle }}</slot>
      </p>
    </div>
    <div v-if="$slots.actions" class="ui-page-head__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.ui-page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-l);
  flex-wrap: wrap;
  margin-bottom: var(--space-l);
}

.work__main > .ui-page-head {
  margin-bottom: var(--space-xs);
}

.ui-page-head__text {
  min-width: 0;
}

.ui-page-head__crumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: var(--space-s);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-xs);
  color: var(--color-text-muted);
}

.ui-page-head__crumbs a {
  color: var(--color-text-secondary);
  text-decoration: underline;
}

.ui-page-head__subtitle {
  margin-top: var(--space-xs);
  color: var(--color-text-secondary);
}

.ui-page-head__actions {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  flex-wrap: wrap;
}
</style>
