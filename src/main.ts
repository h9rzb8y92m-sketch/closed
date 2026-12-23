import './style.css';
import './ui/splash.css';
import lilita from '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2?inline';
import fred5 from '@fontsource/fredoka/files/fredoka-latin-500-normal.woff2?inline';
import fred6 from '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?inline';
import { Game } from './core/Game';
import { G } from './core/ctx';
import { FLOORS } from './levels';
import { T } from './core/i18n';
import { noSplash, splash } from './ui/Splash';
import { paintMaterials } from './ui/materials';
import { watchScreen } from './core/Screen';
import { upright, watchTurn } from './ui/Turn';
import { LOOK } from './graphics/Shape';

const TEST = import.meta.env.DEV || location.hash.includes('collaudo');
async function fonts() {
  try { await Promise.all([['Lilita One', lilita, '400'], ['Fredoka', fred5, '500'], ['Fredoka', fred6, '600']].map(async ([n, u, weight]) => { const f = new FontFace(n, `url(${u})`, { weight }); await f.load(); document.fonts.add(f); })); } catch { /* font di riserva di sistema */ }
}
async function prepare() {
  const b = document.getElementById('boot')!;
  try { paintMaterials(); } catch { /* senza canvas restano le tinte unite */ }
  try { new Game(); } catch (e) { noSplash(); b.textContent = T('Questo dispositivo non riesce ad avviare la grafica 3D (WebGL). Prova con un altro browser.'); throw e; }
  G.game.title(); G.game.start(); b.style.opacity = '0'; setTimeout(() => b.remove(), 450); if (TEST) Object.assign(window, { __G: G, __T: T, __FLOORS: FLOORS.map((f) => f.id), __LOOK: LOOK });
}
async function boot() {
  watchScreen(); watchTurn(); await fonts();
  // il marchio ORENSO accompagna ogni avvio; il collaudo automatico lo salta (in sviluppo si rivede con #marchio)
  if (TEST && location.hash !== '#marchio') { noSplash(); await prepare(); } else { await upright(); await splash(prepare, () => { document.getElementById('shutter')!.className = 'down'; }); await G.game.warmUp(); }
  // PWA: registrazione solo dove è permessa (non nelle app native, nelle pagine incorporate o in file://)
  if (import.meta.env.PROD && !__SINGLE__ && !('Capacitor' in window) && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => { /* il gioco funziona anche senza cache offline */ });
}
void boot();
declare const __SINGLE__: boolean;
