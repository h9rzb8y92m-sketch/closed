// Ogni numeretto deve essere un posto sicuro: il protagonista resta fermo 20 secondi e nessuno deve toccarlo.
import { open, load } from './lib.mjs';
const { b, p } = await open({ w: 320, h: 200 }); let bad = 0;
for (const id of [1, 2, 3, 4, 5, 6, 7, 8]) { await load(p, id); const n = await p.evaluate(() => Math.max(1, __G.level.flags.length));
  for (let f = 0; f < n; f++) { await load(p, id, f); const r = await p.evaluate(() => { const d = {}; const P = __G.player; let ex = null; const g0 = __G.game.goto; __G.game.goto = (...a) => { ex = a[0]; }; __G.save.d.killers = {}; for (let i = 0; i < 1200 && ex === null; i++) { __G.input.x = __G.input.z = 0; __G.game.step(1 / 60); if (__G.game.inUI) break; } __G.game.goto = g0; return [__G.save.d.killers, ex, __G.save.d.flag]; }); if (Object.keys(r[0]).length || r[1] !== null) { bad++; console.log(`Reparto ${id} numeretto ${f}:`, JSON.stringify(r)); } } }
console.log(bad ? bad + ' punti da correggere' : 'tutti i numeretti sono sicuri'); await b.close();
