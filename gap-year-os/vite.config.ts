import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { APP_BACKGROUND, APP_DESCRIPTION, APP_NAME, APP_SHORT_NAME } from './src/config.ts'

/** Replaces %APP_NAME% etc. in index.html with the values from src/config.ts. */
function appConfigInHtml(): Plugin {
  return {
    name: 'app-config-in-html',
    transformIndexHtml: (html) =>
      html
        .replaceAll('%APP_NAME%', APP_NAME)
        .replaceAll('%APP_SHORT_NAME%', APP_SHORT_NAME)
        .replaceAll('%APP_DESCRIPTION%', APP_DESCRIPTION)
        .replaceAll('%APP_BACKGROUND%', APP_BACKGROUND),
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    appConfigInHtml(),
    // Makes the app installable and lets it work offline.
    // A "service worker" keeps a copy of every file on the device; when a new
    // version is deployed, the app shows an "Update" button (see src/lib/pwa.ts).
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: APP_NAME,
        short_name: APP_SHORT_NAME,
        description: APP_DESCRIPTION,
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: APP_BACKGROUND,
        theme_color: APP_BACKGROUND,
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything the app needs, including the fonts, is stored for offline use.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  // The whole app is one ~180 kB (zipped) file, which is fine for an app that is stored on the device.
  build: { chunkSizeWarningLimit: 900 },
})
