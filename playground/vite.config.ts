import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { addClassFallbacks } from '../scripts/classFallbacks';

/** Tailwind's watch build writes `dist/ui.css` without this step of `build:css:ui`. */
const classFallbacks = {
  name: 'class-fallbacks',
  enforce: 'pre' as const,
  transform: (code: string, id: string) =>
    (/dist\/ui\.css/.test(id) && !code.includes('vane-fallback') ? addClassFallbacks(code) : undefined),
};

export default defineConfig({
  plugins: [classFallbacks, react()],
  root: path.resolve(__dirname),
  resolve: {
    alias: {
      '@vaneui/ui': path.resolve(__dirname, '../src/index.ts')
    }
  },
  server: {
    port: 3000,
    open: true,
    host: true,
    strictPort: false
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV)
  }
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nReceived SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nReceived SIGTERM, shutting down gracefully...');
  process.exit(0);
});