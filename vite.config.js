import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// two pages: the app at / and the export guide at /instagram-data-export/
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        guide: resolve(import.meta.dirname, 'instagram-data-export/index.html'),
        ai: resolve(import.meta.dirname, 'ai/index.html'),
      },
    },
  },
});
