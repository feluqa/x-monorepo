import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    emptyOutDir: true,
    manifest: 'manifest.json',
    outDir: 'public/build',
    rollupOptions: {
      input: 'resources/js/main.js',
    },
  },
  server: {
    cors: true,
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
})
