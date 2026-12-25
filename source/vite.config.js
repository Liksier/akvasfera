import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  // Use the same build on a project subpath and at the domain root.
  base: './',
  plugins: [react(), tailwind()],
})
