import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Elenco dei file prodotti dalla build: serve al service worker per l'uso offline. */
const precacheList = (): Plugin => ({
  name: 'precache-list',
  generateBundle(_, bundle) {
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(Object.keys(bundle).filter((f) => f.startsWith('assets/'))) });
  }
});

// Modalita' "pages": build statica per GitHub Pages (base /carte-francesi/).
// Se il repository avra' un altro nome, cambiare qui il percorso.
export default defineConfig(({ mode }) => ({
  plugins: [react(), precacheList()],
  base: mode === 'pages' ? '/carte-francesi/' : './',

  server: { port: 5177 },
  preview: { port: 4177 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
}));
