import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Monta la API de pagos (server/api.ts) dentro del servidor de desarrollo. */
function api(env: Record<string, string>): Plugin {
  return {
    name: 'belgrano-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        const mod = await server.ssrLoadModule('/server/api.ts')
        mod.handle(env, req, res)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return { plugins: [react(), tailwindcss(), api(env)] }
})
