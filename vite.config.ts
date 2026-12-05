import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import packageJson from './package.json' with { type: 'json' };
import { readNetlifyHeaders } from './scripts/netlify-headers.mjs';

const productionHeaders = readNetlifyHeaders(
  fileURLToPath(new URL('./netlify.toml', import.meta.url)),
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
    // Same headers as production, so e2e tests catch CSP and policy regressions.
    headers: productionHeaders,
  },
  build: {
    target: 'baseline-widely-available',
    sourcemap: true,
    // Fonts must stay as files: CSP `font-src 'self'` does not allow data: URIs.
    assetsInlineLimit: (filePath) => (/\.woff2?$/.test(filePath) ? false : undefined),
    reportCompressedSize: true,
  },
});
