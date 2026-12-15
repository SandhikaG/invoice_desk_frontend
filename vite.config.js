import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The frontend is a separate app. Locally, calls to /api are forwarded to the FastAPI backend on port 8000.
// When deployed, set VITE_API_BASE to the backend URL instead (see .env.example).
const proxy = { '/api': 'http://localhost:8000' }

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
})
