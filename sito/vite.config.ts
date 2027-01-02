import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    // In negozio la rete spesso manca: app e dati restano sul dispositivo dopo la prima visita.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,   // lo fa main.tsx, quando la pagina si e' gia' vista
      manifest: {
        name: 'ScentFinder', short_name: 'ScentFinder', lang: 'it', display: 'standalone',
        description: 'Scopri quali profumi ti piacciono, uno alla volta.',
        background_color: '#ffffff', theme_color: '#ffffff',
        icons: [192, 512].map(n => ({ src: `icona-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any' })),
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,json}', 'foto/mini/*.webp'],
        navigateFallbackDenylist: [/^\/__\//],   // le pagine di accesso di Firebase
        globIgnores: ['**/altri.json', '**/boccette-altre.json'],
        runtimeCaching: [{ urlPattern: ({ url }) => url.hostname === 'cdn.shopify.com', handler: 'CacheFirst', options: { cacheName: 'boccette', expiration: { maxEntries: 400, purgeOnQuotaError: true }, cacheableResponse: { statuses: [200] } } }, { urlPattern: ({ url }) => /\/(altri|boccette-altre)\.json$/.test(url.pathname), handler: 'StaleWhileRevalidate', options: { cacheName: 'altri' } }, { urlPattern: ({ url }) => url.pathname.includes('/foto/'), handler: 'CacheFirst', options: { cacheName: 'foto', expiration: { maxEntries: 200 } } }],
        maximumFileSizeToCacheInBytes: 4_000_000,
      },
    }),
  ],
})
