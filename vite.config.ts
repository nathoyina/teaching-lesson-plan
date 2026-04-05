import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import * as envEnc from '@chainlink/env-enc'

// Load encrypted .env.enc into process.env (see @chainlink/env-enc / npx env-enc)
const envEncPath = path.resolve(process.cwd(), '.env.enc')
if (fs.existsSync(envEncPath)) {
  try {
    envEnc.config()
  } catch {
    /* optional */
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const geminiKey =
    env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || ''

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/gemini-api': {
          target: 'https://generativelanguage.googleapis.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/gemini-api/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (geminiKey) {
                proxyReq.setHeader('x-goog-api-key', geminiKey)
              }
            })
          },
        },
      },
    },
  }
})
