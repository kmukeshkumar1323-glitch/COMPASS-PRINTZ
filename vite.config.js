import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// On GitHub Pages the site is served from /<repo>/ so the base path differs
// between dev ("/") and the production build ("/COMPASS-PRINTZ/").
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/COMPASS-PRINTZ/' : '/',
  plugins: [
    react(),
    tailwindcss(),
  ],
}))
