<script setup lang="ts">
import { icons, type IconName } from './icons'

const { name, size = 20, label = undefined } = defineProps<{
  name: IconName
  /** 20 by default; 16 inside small controls and meta lines. */
  size?: 16 | 20 | 24 | 40
  /** Give a label only when the icon carries meaning on its own; otherwise it is hidden from screen readers. */
  label?: string
}>()
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html — markup comes from the local icon registry only -->
  <svg
    class="ui-icon"
    :width="size"
    :height="size"
    viewBox="0 0 20 20"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    v-html="icons[name]"
  />
</template>

<style scoped>
.ui-icon {
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
