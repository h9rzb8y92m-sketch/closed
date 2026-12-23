import { defineConfig } from 'vite';
// Nella build sparisce il rimando a dist/ che serve solo alla pagina sorgente (vedi index.html).
const sorgente = { name: 'togli-rimando', apply: 'build' as const, transformIndexHtml: (h: string) => h.replace(/<!--sorgente-->[\s\S]*?<!--\/sorgente-->\n?/, '') };
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [sorgente],
  define: { __SINGLE__: JSON.stringify(mode === 'single') },
  build: { target: 'es2022', chunkSizeWarningLimit: 6000, assetsInlineLimit: 0 },
  server: { host: true },
  preview: { host: true },
}));
