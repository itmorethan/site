import { VueQueryPlugin } from '@tanstack/vue-query'
import { createApp } from 'vue'
import App from './App.vue'
import { queryClient } from '@/app/queryClient'
import { router } from '@/app/router'
import { useTheme } from '@/shared/composables/useTheme'
import '@/shared/styles/fonts.css'
import '@/shared/styles/tokens.css'
import '@/shared/styles/base.css'

useTheme().apply()
createApp(App).use(VueQueryPlugin, { queryClient }).use(router).mount('#app')
