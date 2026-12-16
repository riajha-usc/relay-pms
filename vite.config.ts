import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' so the built app runs from any static host (incl. the artifact host)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
