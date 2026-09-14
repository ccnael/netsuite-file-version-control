import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  // Served from inside the File Cabinet by a Suitelet, not from a domain
  // root, so asset URLs must be relative to index.html.
  base: './',
  build: {
    outDir: fileURLToPath(new URL('../FileCabinet/SuiteScripts/fcvc/vue-app-bundle', import.meta.url)),
    emptyOutDir: true,
    // One CSS file, since the whole app is injected as a single bundle.
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: 'index.js',
        chunkFileNames: 'index.js',
        assetFileNames: (assetInfo) =>
          assetInfo.names?.some((name) => name.endsWith('.css')) ? 'style.css' : '[name][extname]',
      },
    },
  },
})
