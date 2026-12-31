import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base, so the built site works on Vercel, GitHub Pages or a subfolder.
// "preview" mode packs the photos into the code, for hosts that only serve a single page.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1400, assetsInlineLimit: mode === 'preview' ? (f) => /\.(jpg|webp)$/.test(f) : undefined },
}))
