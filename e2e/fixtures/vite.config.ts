import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: path.resolve(__dirname),
  resolve: {
    alias: {
      '@vaneui/ui': path.resolve(__dirname, '../../src/index.ts'),
    },
  },
  // Both pages are built for `vite preview`: a dev server transforms on every request, slow on a cold CI.
  build: {
    rollupOptions: {
      input: {
        test: path.resolve(__dirname, 'test.html'),
        'test-tailwind': path.resolve(__dirname, 'test-tailwind.html'),
        'test-next': path.resolve(__dirname, 'test-next.html'),
      },
    },
    // Skip minification — the harness only runs in tests; saves build time.
    minify: false,
    sourcemap: false,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
