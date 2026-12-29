import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { brand } from './scripts/brand.js';
import { site } from './scripts/site/plugin.js';

export default defineConfig({
  base: './',
  plugins: [site(), vue(), brand()],
  build: { chunkSizeWarningLimit: 1500 },
  // The check of saved games (game/saveFile.worker.js) loads the lands, and these their scripts with import()
  worker: { format: 'es' },
  test: { environment: 'node', include: ['tests/**/*.test.js'], testTimeout: 60_000 },
});
