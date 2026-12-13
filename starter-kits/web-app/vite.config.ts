import { defineConfig } from 'vite'
import feluqa from '@feluqa/frontend/vite'

export default defineConfig({
  plugins: [feluqa()],
  server: { host: 'localhost', port: 5173, strictPort: true },
})
