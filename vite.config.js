import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { handleApi } from './server/api.js'
import { env } from './server/env.js'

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

// Link previews need full addresses, so they only appear when SITE_URL is set.
// Render, the host, gives the address by itself.
const linkPreview = {
  name: 'link-preview',
  transformIndexHtml: () => {
    const site = (env('SITE_URL') || env('RENDER_EXTERNAL_URL'))?.replace(/\/+$/, '')
    if (!site) return []
    const tags = {
      'og:url': `${site}/`,
      'og:image': `${site}/preview.jpg`,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': 'Weather Wizard, with a smiling sun in a blue sky',
    }
    return Object.entries(tags).map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' }))
  },
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), api, linkPreview],
})
