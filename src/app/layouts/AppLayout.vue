<script setup lang="ts">
import AppHeader from '@/app/layouts/AppHeader.vue'
import BannerList from '@/shared/ui/BannerList.vue'
import { useNotificationStream } from '@/features/notifications/useNotificationStream'

useNotificationStream()
</script>

<template>
  <AppHeader />
  <BannerList />
  <RouterView />
</template>
