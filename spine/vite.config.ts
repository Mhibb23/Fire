import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'fonts/*.woff2'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,ico}'],
        // Everything the app needs lives in the precache — no runtime network fetches.
        navigateFallback: 'index.html',
      },
      manifest: {
        id: '/',
        name: 'Spine — trip companion',
        short_name: 'Spine',
        description: 'An offline-first trip companion: what is happening now, what would break the trip, and where you need to be.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#11161d',
        theme_color: '#11161d',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
})
