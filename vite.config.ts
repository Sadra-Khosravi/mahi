import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

/* Three builds from one source:
   web     the landing page at / and the app at /app/        → dist
   native  the app alone, for Windows, Android and iOS        → dist-native
   single  the app alone, in one HTML file that opens offline → dist-single */
export default defineConfig(({ mode }) => {
  const here = import.meta.dirname, web = !['native', 'single'].includes(mode), single = mode === 'single';
  return {
    root: web ? here : resolve(here, 'app'), base: './', publicDir: single ? false : resolve(here, 'public'),
    plugins: [
      react(), tailwindcss(),
      single && viteSingleFile(), single && { name: 'no-links', enforce: 'pre' as const, transformIndexHtml: { order: 'pre' as const, handler: (h: string) => h.replace(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>\n?/g, '') } },
      // The apps don't need what is only for the website, least of all the installers themselves.
      mode === 'native' && { name: 'site-only', closeBundle() { for (const f of ['download', '_headers', '404.html']) rmSync(resolve(here, 'dist-native', f), { recursive: true, force: true }); } },
      // On a slow line the letters should come before everything else.
      web && { name: 'fonts-first', transformIndexHtml: { order: 'post' as const, handler: (_: string, { bundle, path }: { bundle?: object; path: string }) => Object.keys(bundle ?? {}).filter(f => /iransansx.*woff2$/.test(f)).map(f => ({ tag: 'link', injectTo: 'head-prepend' as const, attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: (path.includes('/app/') ? '../' : './') + f } })) } },
      // Keeps the site and the app on the device after the first visit, so both open without a connection.
      web && VitePWA({ injectRegister: false, manifest: false, registerType: 'autoUpdate', workbox: { globPatterns: ['**/*.{html,js,css,woff2,svg,png,webmanifest}'], globIgnores: ['download/**'], navigateFallback: null, cleanupOutdatedCaches: true, clientsClaim: true, skipWaiting: true, ignoreURLParametersMatching: [/.*/], maximumFileSizeToCacheInBytes: 4e6 } })
    ],
    build: {
      outDir: resolve(here, web ? 'dist' : `dist-${mode}`), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900,
      rollupOptions: web ? { input: { home: resolve(here, 'index.html'), app: resolve(here, 'app/index.html') } } : { input: resolve(here, 'app/index.html') }
    },
    test: { environment: 'happy-dom', include: ['test/**/*.test.ts'], root: here },
    server: { port: 5173, strictPort: true }, clearScreen: false
  };
});
