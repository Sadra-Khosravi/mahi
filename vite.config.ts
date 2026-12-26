import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/* Three builds from one source:
   web     the landing page at / and the app at /app/        → dist
   native  the app alone, for Windows, Android and iOS        → dist-native
   single  the app alone, in one HTML file that opens offline → dist-single */
export default defineConfig(({ mode }) => {
  const here = import.meta.dirname, web = !['native', 'single'].includes(mode), single = mode === 'single';
  return {
    root: web ? here : resolve(here, 'app'), base: './', publicDir: single ? false : resolve(here, 'public'),
    plugins: [react(), tailwindcss(), single && viteSingleFile(), web && { name: 'app-icons', closeBundle() { if (existsSync('dist/sw.js')) cpSync('dist/sw.js', 'dist/app/sw.js'); } }],
    build: {
      outDir: resolve(here, web ? 'dist' : `dist-${mode}`), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900,
      rollupOptions: web ? { input: { home: resolve(here, 'index.html'), app: resolve(here, 'app/index.html') } } : { input: resolve(here, 'app/index.html') }
    },
    server: { port: 5173, strictPort: true }, clearScreen: false
  };
});
