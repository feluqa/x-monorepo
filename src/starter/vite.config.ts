import { defineConfig } from 'vite'
import feluqa from '@feluqa/frontend/vite'

export default defineConfig({
  plugins: [feluqa({ pages: 'resources/js/pages', inertiaContract: 1, outDir: 'public/build' })],
  server: { host: 'localhost', port: 5173, strictPort: true },
})
