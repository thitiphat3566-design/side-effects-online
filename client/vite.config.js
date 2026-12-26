import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
      ],
      manifest: {
        id: '/',
        name: 'Side Effects - อาการข้างเคียง',
        short_name: 'อาการข้างเคียง',
        description: 'เกมการ์ดปาร์ตี้กินยารักษาโรคแล้วแกล้งเพื่อน',
        theme_color: '#131629',
        background_color: '#131629',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'landscape',
        start_url: '/',
        scope: '/',
        lang: 'th',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,svg,webmanifest}'],
        // แยกไฟล์อาร์ตเวิร์กการ์ดขนาดใหญ่ไว้แคชอัตโนมัติตอนเปิดดู (Runtime Cache) เพื่อให้เข้าเว็บครั้งแรกเร็วสุดๆ
        globIgnores: ['**/cards/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/socket\.io/, /^\/api/],
        runtimeCaching: [
          {
            urlPattern: /\/cards\/.*\.png$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'side-effects-cards-art-v1',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 วัน
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'side-effects-google-fonts',
              expiration: {
                maxEntries: 12,
                maxAgeSeconds: 365 * 24 * 60 * 60,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'socket.io-client'],
          motion: ['framer-motion', 'canvas-confetti'],
        },
      },
    },
  },
});
