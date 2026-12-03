import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative asset paths: the same build works at a domain root (Netlify/Vercel)
  // and under a sub-path (GitHub Pages: /upstream/). Routing is hash-based.
  base: './',
  plugins: [react(), tailwindcss()],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
} as any)
