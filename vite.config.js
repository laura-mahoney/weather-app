import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { handleApi } from './server/api.js'

// Runs the API inside the dev server, so `npm run dev` starts everything.
const api = {
  name: 'weather-api',
  configureServer: (server) => {
    server.middlewares.use(handleApi)
  },
  configurePreviewServer: (server) => {
    server.middlewares.use(handleApi)
  },
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), api],
})
