import { VueQueryPlugin } from '@tanstack/vue-query'
import { createApp } from 'vue'
import App from './App.vue'
import { queryClient } from './api/queryClient'
import { useTheme } from './composables/useTheme'
import { router } from './router'
import './styles/tokens.css'
import './styles/base.css'

useTheme().apply()
createApp(App).use(VueQueryPlugin, { queryClient }).use(router).mount('#app')
