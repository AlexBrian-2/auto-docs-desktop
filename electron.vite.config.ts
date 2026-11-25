import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'
import path from 'node:path'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: { outDir: 'dist-electron/main' }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: { outDir: 'dist-electron/preload' }
  },
  renderer: {
    root: '.',
    build: { outDir: 'dist', rollupOptions: { input: 'index.html' } },
    plugins: [react()],
    css: { postcss: { plugins: [tailwindcss, autoprefixer] } },
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } }
  }
})