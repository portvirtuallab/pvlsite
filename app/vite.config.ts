import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// React islands for the static pages. Output is committed to assets/app, so
// GitHub Pages keeps publishing from the branch with no build of its own.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: process.env.PVL_OUT || '../assets/app',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: 'src/main.tsx',
      output: { entryFileNames: 'pvl-app.js', chunkFileNames: '[name]-[hash].js', assetFileNames: '[name]-[hash][extname]' },
    },
  },
});
