import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The dashboard calls the API through these paths; Vite forwards them to the
// FastAPI server on :8000 in dev, so the browser makes same-origin requests.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/transactions': 'http://localhost:8000',
      '/charge': 'http://localhost:8000',
      '/metrics': 'http://localhost:8000',
      '/customers': 'http://localhost:8000',
      '/health': 'http://localhost:8000',
    },
  },
})
