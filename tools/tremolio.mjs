// Sfarfallio in movimento: la camera segue il personaggio che cammina e per centinaia di fotogrammi si guarda sempre lo stesso punto del pavimento.
// Se il colore di quel punto va avanti e indietro da un fotogramma all'altro, a occhio nudo il pavimento sfrigola.
// node tools/tremolio.mjs <reparti|all> [densità schermo] [variante: '', ombre (senza ombre), liscio (senza texture)]
import { open, load } from './lib.mjs'; import fs from 'fs';
const [which = 'all', dpr = '1', varia = '', look = ''] = process.argv.slice(2), { b, p } = await open({ w: 760, h: 400, dsf: +dpr }); let S = 0, N = 0; if (look) await p.evaluate(async (v) => { __LOOK.value.set(...v); }, look.split(',').map(Number));
for (const id of which === 'all' ? [1, 2, 3, 4, 5, 6, 7, 8] : which.split(',').map(Number)) {
  await p.evaluate(() => { const s = __G.save.d; s.flags = { 'g.met': 1, 'g.dead': 1, '8.finta': 1 }; s.tool = true; }); await load(p, id, 0);
  const r = await p.evaluate(async ([varia]) => {
    const G = __G, P = G.player, L = G.level, g = G.game, R = g.renderer, gl = R.getContext(); g.silent = true; g.frozen = true; P.god = true; const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, V = P.pos.constructor, v = new V(); if (varia === 'ombre') g.sun.castShadow = false;
    const pts = []; for (const q of L.route) { const l = pts[pts.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 9) pts.push(q); } const out = [];
    for (const [x, z] of pts.slice(0, 4)) {
      const f = L.flags.reduce((a, q) => (Math.hypot(q.sx - x, q.sz - z) < Math.hypot(a.sx - x, a.sz - z) ? q : a)); let y = -99; for (const o of [0.6, 2, 4, 8]) { const c = L.floorAt(x, z, f.y + o); if (c > -50) { y = c; break; } } if (y < -50) continue; P.place(x, y, z, 0); G.cam.snap(P.pos); for (let i = 0; i < 40; i++) G.cam.update(1 / 20, P.pos, 0, 0, null); P.hero.root.visible = false;
      const W = []; for (let i = -70; i < 70; i++) for (let j = -50; j < 40; j++) { const X = x + i * 0.07, Z = z + j * 0.07, c = L.floorAt(X, Z, y + 0.3, 0); if (Math.abs(c - y) < 0.02) W.push([X, c, Z]); }
      const F = 14, C = new Float32Array(W.length * F), A = new Uint8Array(w * h * 4), cam = G.cam.cam;
      for (let k = 0; k < F; k++) { P.pos.set(x + k * 0.043, y, z + k * 0.031); P.prev.copy(P.pos); P.visY = y; g.render(1, 1 / 60); P.hero.root.visible = false; gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, A); cam.updateMatrixWorld(); for (let i = 0; i < W.length; i++) { v.set(...W[i]).project(cam); const sx = (v.x * 0.5 + 0.5) * w - 0.5, sy = (v.y * 0.5 + 0.5) * h - 0.5, ix = Math.floor(sx), iy = Math.floor(sy); if (ix < 0 || iy < 0 || ix + 1 >= w || iy + 1 >= h) { C[i * F + k] = NaN; continue; } const tx = sx - ix, ty = sy - iy, L0 = (a, c) => { const o = (c * w + a) * 4; return A[o] * 0.3 + A[o + 1] * 0.59 + A[o + 2] * 0.11; }; C[i * F + k] = (L0(ix, iy) * (1 - tx) + L0(ix + 1, iy) * tx) * (1 - ty) + (L0(ix, iy + 1) * (1 - tx) + L0(ix + 1, iy + 1) * tx) * ty; } }
      // quanto un punto va avanti e indietro (non quanto cambia: un'ombra che passa cambia una volta sola)
      let s = 0, n = 0, bad = 0; for (let i = 0; i < W.length; i++) { let e = 0, ok = true; for (let k = 1; k < F - 1; k++) { const a = C[i * F + k - 1], c = C[i * F + k], d = C[i * F + k + 1]; if (!(a === a && c === c && d === d)) { ok = false; break; } if ((c - a) * (d - c) < 0) e += Math.min(Math.abs(c - a), Math.abs(d - c)); } if (!ok) continue; e /= F - 2; s += e; n++; if (e > 3) bad++; }
      out.push([+x.toFixed(1), +z.toFixed(1), n, s / n, bad / n * 100]); }
    P.hero.root.visible = true; if (varia === 'ombre') g.sun.castShadow = true; return out;
  }, [varia]);
  const a = r.reduce((q, o) => q + o[3], 0) / r.length, c = r.reduce((q, o) => q + o[4], 0) / r.length; S += a; N++; console.log(`Reparto ${id}: tremolio medio ${a.toFixed(3)} · punti che sfrigolano ${c.toFixed(2)}% · peggiore ${r.sort((q, o) => o[4] - q[4])[0].map((q) => +q.toFixed(2)).join(' ')}`);
}
console.log('media', (S / N).toFixed(3)); await b.close(); void fs;
