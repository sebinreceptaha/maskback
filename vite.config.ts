import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// BASE_PATH is set when the site is served from a sub path (GitHub Pages: /maskback/).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  worker: { format: 'es' },
  server: { port: 5287, strictPort: true },
})
