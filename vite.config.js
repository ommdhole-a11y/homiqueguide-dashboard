import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the API is proxied, so the session cookie is first-party.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/uploads': { target: 'http://localhost:4000', changeOrigin: true },
      '/api': { target: 'http://localhost:4000', changeOrigin: false },
    },
  },
});
