import { createApp } from 'vue'
import App from './App.vue'
import { useTheme } from './composables/useTheme'
import { router } from './router'
import './styles/tokens.css'
import './styles/base.css'

useTheme().apply()
createApp(App).use(router).mount('#app')
