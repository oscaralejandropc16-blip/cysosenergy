import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: false
  },
  build: {
    // Keep the initial landing bundle in 1 JS + 1 CSS request to cut Vercel CDN request counts
    chunkSizeWarningLimit: 900
  }
});
