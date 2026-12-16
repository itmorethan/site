import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

// The site, the main API and the live-coding service are served from one origin through this proxy,
// so the HttpOnly cookie `accessToken` reaches both backends. In production Caddy does the same (see the deploy repository).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = env.VITE_PROXY_API ?? 'http://localhost:8080'
  const liveCodingUrl = env.VITE_PROXY_LIVE_CODING ?? 'http://localhost:8081'

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '^/api/interviews/[^/]+/(connections|extensions|participants|status|recording|code)': {
          target: liveCodingUrl,
        },
        '/ws': {
          target: liveCodingUrl,
          ws: true,
        },
        '/api': {
          target: apiUrl,
        },
      },
    },
  }
})
