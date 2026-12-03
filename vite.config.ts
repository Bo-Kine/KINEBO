import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' zodat de app in elke submap werkt (bv. GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react()],
})
