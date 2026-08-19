import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The base path matches the GitHub Pages project URL. Override it with
// PARALLAX_FX_BASE=/ when serving the built site from a domain root.
const base = process.env.PARALLAX_FX_BASE ?? '/parallax-fx/';

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    alias: {
      // Point at the source so the demo hot reloads while the library is edited.
      'parallax-fx': resolve(__dirname, '../../packages/parallax-fx/src/index.ts'),
    },
  },
  build: {
    target: 'es2019',
    outDir: 'dist',
  },
});
