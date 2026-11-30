import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    assetsInlineLimit: 0,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          touchstone: ['@touchstone/core', '@touchstone/gauntlet']
        }
      }
    }
  },
  server: {
    headers: {
      'Access-Control-Allow-Origin': '*'
    }
  }
});
