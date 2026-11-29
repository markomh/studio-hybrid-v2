import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  define: {
    'import.meta.env.APP_VERSION': JSON.stringify(process.env.npm_package_version),
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        'ui-kit': resolve(__dirname, 'ui-kit.html'),
      },
      output: {
        manualChunks: (id) => {
          if (id.includes('pdf-lib') || id.includes('fontkit') || id.includes('packages/core/src/pdf')) {
            return 'pdf-engine';
          }
          if (id.includes('jszip') || id.includes('packages/core/src/export')) {
            return 'zip-engine';
          }
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
