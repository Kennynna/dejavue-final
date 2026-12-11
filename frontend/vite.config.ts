import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: true,
      },
      manifest: {
        name: 'Dejavue Parfume',
        short_name: 'Dejavue',
        description: 'Оригинальные ароматы в Грозном',
        theme_color: '#4a2c2a',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/parfume/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/parfume/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/parfume/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  server: { proxy: { '/api': 'http://localhost:4070', '/uploads': 'http://localhost:4070' } },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})

