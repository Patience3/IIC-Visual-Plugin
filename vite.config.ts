import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const extension = mode === 'extension'
  return {
    plugins: [react()],
    publicDir: false,
    build: extension
      ? {
          outDir: 'dist',
          emptyOutDir: true,
          sourcemap: false,
          cssCodeSplit: false,
          rollupOptions: {
            input: fileURLToPath(new URL('./src/content/main.tsx', import.meta.url)),
            output: {
              format: 'iife',
              inlineDynamicImports: true,
              entryFileNames: 'content.js',
              name: 'IicVisualContent',
            },
          },
        }
      : undefined,
    server: {
      port: 5173,
    },
  }
})
