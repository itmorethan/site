<script setup lang="ts">
const { size = 22 } = defineProps<{
  size?: number
}>()
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="32" cy="17.5" r="7" />
    <circle cx="17.5" cy="23.5" r="6.2" />
    <circle cx="46.5" cy="23.5" r="6.2" />

    <path
      d="M7 43.8V40.8C7 34.8 11.7 31 17.5 31C19.3 31 21 31.4 22.4 32.1C20.5 34.7 19.4 38 19.4 41.8V50.8L7 43.8Z"
    />
    <path
      d="M21.8 41.8C21.8 38.2 22.7 35.4 24.3 33.7C26.9 35.8 28.4 39 28.4 42.8V52H23.6L21.8 51V41.8Z"
    />
    <path
      d="M32 26.4C35.5 26.4 38.6 28.1 40.6 30.8C36.3 32.5 33.4 36.8 33.4 42.4V52H30.6V42.4C30.6 36.8 27.7 32.5 23.4 30.8C25.4 28.1 28.5 26.4 32 26.4Z"
    />
    <path
      d="M42.2 41.8C42.2 38.2 41.3 35.4 39.7 33.7C37.1 35.8 35.6 39 35.6 42.8V52H40.4L42.2 51V41.8Z"
    />
    <path
      d="M57 43.8V40.8C57 34.8 52.3 31 46.5 31C44.7 31 43 31.4 41.6 32.1C43.5 34.7 44.6 38 44.6 41.8V50.8L57 43.8Z"
    />
  </svg>
</template>
