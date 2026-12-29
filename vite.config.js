import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/mnemochrome/',
  build: { target: 'es2022', modulePreload: { polyfill: false } },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate', // whoever has the old game on their phone gets this one the next time they open it
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/favicon-16.png', 'font/*.woff2'],
      manifest: {
        name: 'Mnemochrome', short_name: 'Mnemochrome', description: 'See a color. Flip it over. Mix it back from memory, with paint.', theme_color: '#150e0a', background_color: '#150e0a', display: 'standalone', scope: '/mnemochrome/', start_url: '/mnemochrome/',
        icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], runtimeCaching: [{ urlPattern: ({ url }) => /\/mnemochrome\/(room\/|things\/|kit\.mp3|more\.mp3|dabs\.webp)/.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'room', expiration: { maxEntries: 110 } } }], // pictures and sounds are large: they are kept once they have been used, and asked for by another number when they change
        skipWaiting: true, clientsClaim: true, cleanupOutdatedCaches: true }
    })
  ]
})
