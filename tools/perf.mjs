// Costo di scena per reparto: chiamate di disegno e triangoli (ombre comprese), più il tempo CPU della simulazione.
import { open, load } from './lib.mjs';
const { b, p } = await open({ w: 874, h: 402 });
for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9]) { await load(p, id); console.log(id, await p.evaluate(() => { const G = window.__G, L = G.level, r = G.game.renderer, P = G.player; P.god = true; let mc = 0, mt = 0, at = '', n = 0, sc = 0; const pts = L.flags.map((f) => [f.sx, f.y, f.sz]).concat(L.route.filter((_, i) => i % 6 === 0).map((q) => [q[0], null, q[1]])); let sim = 0, ns = 0, worst = 0;
  for (const [x, y, z] of pts) { const yy = y ?? Math.max(-3, L.floorAt(x, z, 60)); P.place(x, yy, z, 0); G.cam.snap(P.pos); for (let i = 0; i < 40; i++) { const t0 = performance.now(); G.game.step(1 / 60); const d = performance.now() - t0; sim += d; ns++; worst = Math.max(worst, d); } G.cam.update(1 / 20, P.pos, 0, 0, null); G.game.render(1, 0.0001); const i = r.info.render; if (i.triangles > mt) { mt = i.triangles; at = x.toFixed(0) + ',' + z.toFixed(0); } mc = Math.max(mc, i.calls); sc += i.calls; n++; }
  return `chiamate max ${mc} media ${(sc / n).toFixed(0)} · triangoli max ${(mt / 1000).toFixed(0)}k a ${at} · simulazione ${(sim / ns).toFixed(2)} ms/passo (max ${worst.toFixed(1)}) · geometrie ${r.info.memory.geometries} texture ${r.info.memory.textures}`; })); }
await b.close();
