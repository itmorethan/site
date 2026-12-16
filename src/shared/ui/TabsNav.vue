<script setup lang="ts" generic="T extends string">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

/**
 * Underline tabs inside a page (Анкета / Контест / История).
 * Either local state (v-model) or route tabs (each item has `to`; the active one is matched by the router).
 */
export interface TabItem<V extends string = string> {
  value: V
  label: string
  count?: number
  to?: RouteLocationRaw
}

const model = defineModel<T>()

const { items, label } = defineProps<{
  items: TabItem<T>[]
  /** Accessible name of the tab list. */
  label: string
}>()
</script>

<template>
  <div class="ui-tabs" role="tablist" :aria-label="label">
    <template v-for="item in items" :key="item.value">
      <RouterLink
        v-if="item.to"
        v-slot="{ href, navigate, isExactActive }"
        :to="item.to"
        custom
      >
        <a
          :href="href"
          class="ui-tabs__item"
          role="tab"
          :aria-selected="isExactActive"
          @click="navigate"
        >
          {{ item.label }}<span v-if="item.count !== undefined" class="ui-tabs__count">{{ item.count }}</span>
        </a>
      </RouterLink>
      <button
        v-else
        type="button"
        class="ui-tabs__item"
        role="tab"
        :aria-selected="model === item.value"
        @click="model = item.value"
      >
        {{ item.label }}<span v-if="item.count !== undefined" class="ui-tabs__count">{{ item.count }}</span>
      </button>
    </template>
  </div>
</template>

<style scoped>
.ui-tabs {
  display: flex;
  gap: var(--space-l);
  box-shadow: inset 0 -1px 0 var(--color-border);
  overflow-x: auto;
  scrollbar-width: none;
}

.ui-tabs__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition: color var(--duration-fast) var(--ease-out);
}

.ui-tabs__item:hover {
  color: var(--color-text);
  text-decoration: none;
}

.ui-tabs__item[aria-selected='true'] {
  color: var(--color-primary-text);
  border-bottom-color: var(--color-primary);
}

.ui-tabs__count {
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-hover);
  color: var(--color-text-secondary);
  font-size: var(--font-size-2xs);
  line-height: 18px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
