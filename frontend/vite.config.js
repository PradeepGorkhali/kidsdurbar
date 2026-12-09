import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'logo.png', 'kids-durbar-logo.jpg'],
      manifest: {
        id: '/',
        name: 'Kids Durbar',
        short_name: 'Kids Durbar',
        description: 'Curated children clothing, wooden toys, and lifestyle store.',
        theme_color: '#805921',
        background_color: '#fffaf1',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/logo.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
  },
});
