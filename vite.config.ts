/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Served from / locally, and from a sub-path where the host needs one:
// BASE_PATH=/bookshelf/ for GitHub Pages (see .github/workflows/deploy.yml).
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // Ask before swapping versions: a silent reload could drop a note mid-sentence.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'My Library',
        short_name: 'Library',
        description: 'The books you have read, spine-out on a shelf, with your notes inside.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#1B231E',
        theme_color: '#1B231E',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The app shell is precached; the OCR engine (17 MB) and barcode reader (1 MB) are not (see runtimeCaching).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['ocr/**', 'scan/**'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Cached the first time a cover is read or a barcode scanned, so later adds work offline.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && (url.pathname.startsWith(`${base}ocr/`) || url.pathname.startsWith(`${base}scan/`)),
            handler: 'CacheFirst',
            options: {
              cacheName: 'ocr-engine',
              expiration: { maxEntries: 12 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  css: { modules: { localsConvention: 'camelCaseOnly' } },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    setupFiles: ['tests/unit/setup.ts'],
  },
});
