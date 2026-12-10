/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: {
    // lerd proxies *.test at this dev server and sends the site domain as Host.
    allowedHosts: ['.test'],
  },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'prompt',
      includeManifestIcons: false,
      manifest: {
        name: 'Clayframe',
        short_name: 'Clayframe',
        description: 'Offline stop-motion studio. Shoot with a webcam and onion skinning, or turn a folder of images into an animation.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#303446',
        theme_color: '#303446',
        categories: ['photo', 'productivity'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/og-image.png'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
  },
});
