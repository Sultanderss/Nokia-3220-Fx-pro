import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    minify: 'esbuild',
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          icons: ['lucide-react']
        }
      }
    }
  },
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    open: false
    // Removed COOP/COEP headers to avoid CORS/Isolation issues on Android
  },
  preview: {
    host: true,
    port: 4173
  }
})
