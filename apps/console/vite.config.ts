import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from one origin in every deployment: clinician at /, patient at /patient/, console at /console/, API at /api.
export default defineConfig({
  base: '/console/',
  plugins: [react()],
  server: {
    port: 5175,
    proxy: { '/api': { target: process.env.MEDX_API ?? 'http://127.0.0.1:8000', changeOrigin: false } },
  },
  preview: { port: 5175 },
  build: { outDir: 'dist', sourcemap: true, assetsInlineLimit: 0 },
});
