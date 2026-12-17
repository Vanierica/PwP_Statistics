import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/api.js'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'tournament-api',
      configureServer(server) {
        server.middlewares.use('/api', createApi({ development: true }))
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    allowedHosts: ['terminal.local'],
    fs: { deny: ['.env', '.env.*', '**/*.{crt,pem,sqlite,sqlite-*}', '**/data/**', '**/.git/**'] },
  },
})
