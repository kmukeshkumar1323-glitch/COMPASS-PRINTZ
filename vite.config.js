import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// The base path is configurable so the same code deploys to different hosts:
//   - Vercel (and dev): served from "/" (default)
//   - GitHub Pages: served from "/<repo>/", set VITE_BASE_PATH=/COMPASS-PRINTZ/
//     as a build-time env var when deploying there.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
  ],
})
