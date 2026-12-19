/**
 * Vite build and dev-server configuration for CardCraft AI.
 *
 * Uses the official React plugin for JSX/Fast Refresh and the Tailwind CSS v4
 * Vite plugin for zero-config utility compilation with no external font CDNs.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5178,
    strictPort: false,
  },
});
