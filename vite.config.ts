import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { pulseApiPlugin } from './vite-plugin-pulse'

// Project Pulse Map runs entirely on the user's machine. The scanner middleware
// (pulseApiPlugin) gives the React client a local /api surface during `npm run dev`
// and `npm run preview` — no external services, no auth.
export default defineConfig({
  plugins: [react(), pulseApiPlugin()],
  server: {
    port: 5173,
    strictPort: false,
  },
})
