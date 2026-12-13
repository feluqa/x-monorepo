import { defineConfig } from 'vite'
import feluqaHTML from '@feluqa/html-elements/vite'

export default defineConfig({
  plugins: [feluqaHTML()],
  build: { outDir: 'dist' },
  server: { host: 'localhost', port: 5173, strictPort: true },
})
