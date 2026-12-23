// Mette codice e stile dentro index.html. node tools/single.mjs dist → il sito: un index.html più icone, manifest e service worker.
// node tools/single.mjs dist-single solo → un unico file apribile ovunque, anche senza server.
import fs from 'node:fs'; import path from 'node:path';
const [D = 'dist', solo = ''] = process.argv.slice(2); let h = fs.readFileSync(path.join(D, 'index.html'), 'utf8');
h = h.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>${fs.readFileSync(path.join(D, f), 'utf8')}</style>`);
let js = ''; h = h.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, f) => { js += fs.readFileSync(path.join(D, f), 'utf8'); return ''; }).replace(/<link rel="modulepreload"[^>]*>/g, '');
if (solo) { const icon = 'data:image/png;base64,' + fs.readFileSync('public/icon-192.png').toString('base64'); h = h.replace(/<link rel="manifest"[^>]*>/, '').replace(/href="\.\/icon-(192|180)\.png"/g, `href="${icon}"`); }
h = h.replace('</body>', () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>\n</body>`); fs.writeFileSync(path.join(D, 'index.html'), h);
for (const f of fs.readdirSync(D)) if (solo ? f !== 'index.html' : f === 'assets') fs.rmSync(path.join(D, f), { recursive: true });
console.log(`${D}/index.html`, (h.length / 1e6).toFixed(2), 'MB');
