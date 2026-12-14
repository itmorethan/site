<script setup lang="ts">
import AppHeader from '@/app/layouts/AppHeader.vue'
import BannerList from '@/shared/ui/BannerList.vue'
</script>

<template>
  <AppHeader />
  <BannerList />
  <RouterView />
</template>
