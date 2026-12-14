<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import BannerList from '@/components/BannerList.vue'

const route = useRoute()
</script>

<template>
  <AppHeader v-if="!route.meta.bare" />
  <BannerList v-if="!route.meta.bare" />
  <RouterView :key="route.path" />
</template>
