import { defineConfig } from 'vite';

// base './' so the build works from any GitHub Pages sub-path.
export default defineConfig({
  base: './',
  server: { port: 5180 },
  build: { chunkSizeWarningLimit: 2000 },
});
