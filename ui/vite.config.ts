import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/matches': 'http://localhost:8000',
      '/status': 'http://localhost:8000',
      '/run': 'http://localhost:8000',
      '/book': 'http://localhost:8000',
      '/unbook': 'http://localhost:8000',
      '/health': 'http://localhost:8000',
    },
  },
})
