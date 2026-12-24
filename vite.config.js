import { defineConfig } from 'vite';
// Relative paths so the build works from any folder; fonts are inlined, photos stay as files.
export default defineConfig({ base: './', build: { assetsInlineLimit: f => f.endsWith('.woff2'), chunkSizeWarningLimit: 900 } });
