import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss()],
  base: './',
  optimizeDeps: { noDiscovery: true },
  build: {
    rollupOptions: {
      input: [
        'index.html',
        ...readdirSync('pages')
          .filter((name) => name.endsWith('.html'))
          .map((name) => 'pages/' + name)
      ].map((name) => resolve(name))
    }
  }
});
