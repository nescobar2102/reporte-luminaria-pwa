import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/', // 👈 Esta línea es CLAVE para que funcione bien en nip.io
  plugins: [react()],
  build: {
    outDir: 'dist', // Por si quieres asegurarte de usar "dist" como carpeta de build
  },
})
