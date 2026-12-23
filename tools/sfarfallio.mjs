// Caccia alle superfici che sfarfallano: da ogni punto del percorso disegna due volte la stessa scena spostando la camera di 3 mm.
// Dove due facce si contendono lo stesso piano i pixel cambiano di colpo. node tools/sfarfallio.mjs <reparti|all> [soglia]
import { open, load } from './lib.mjs'; import fs from 'fs';
const [which = 'all', lim = '26'] = process.argv.slice(2); const W = 640, H = 360, { b, p } = await open({ w: W, h: H }); let n = 0;
for (const id of which === 'all' ? [1, 2, 3, 4, 5, 6, 7, 8] : which.split(',').map(Number)) {
  await p.evaluate(() => { const s = __G.save.d; s.flags = { 'g.met': 1, 'g.dead': 1, '8.finta': 1 }; s.tool = true; }); await load(p, id, 0);
  const pts = await p.evaluate(() => { const R = __G.level.route, o = []; for (let i = 0; i < R.length; i++) { const l = o[o.length - 1]; if (!l || Math.hypot(R[i][0] - l[0], R[i][1] - l[1]) > 5) o.push([R[i][0], R[i][1]]); } return o; }); const out = [];
  for (const [x, z] of pts) {
    const r = await p.evaluate(([x, z, lim]) => {
      const G = __G, P = G.player, L = G.level, g = G.game, R = g.renderer, gl = R.getContext(); P.god = true; const f = L.flags.reduce((a, q) => (Math.hypot(q.sx - x, q.sz - z) < Math.hypot(a.sx - x, a.sz - z) ? q : a)); let y = 0; for (const o of [0.6, 2, 4, 8]) { const v = L.floorAt(x, z, f.y + o); if (v > -50) { y = v; break; } } P.place(x, y, z, 0); for (let i = 0; i < 30; i++) G.cam.update(1 / 20, P.pos, 0, 0, null); P.hero.root.visible = false; P.render(1); const c = G.cam.cam; c.updateMatrixWorld();
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, A = new Uint8Array(w * h * 4), B = new Uint8Array(w * h * 4), p0 = c.position.clone(); R.shadowMap.needsUpdate = true; R.render(g.scene, c); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, A); const D = new Uint8Array(w * h); for (const [dx, dy, dz] of [[0.003, 0, 0], [0, 0.003, 0.002]]) { c.position.set(p0.x + dx, p0.y + dy, p0.z + dz); c.updateMatrixWorld(); R.render(g.scene, c); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, B); for (let i = 0; i < w * h; i++) { const d = Math.max(Math.abs(A[i * 4] - B[i * 4]), Math.abs(A[i * 4 + 1] - B[i * 4 + 1]), Math.abs(A[i * 4 + 2] - B[i * 4 + 2])); if (d > lim) D[i] = 1; } } c.position.copy(p0); c.updateMatrixWorld();
      // un gruppo di pixel instabili in un riquadro di 16 è una superficie contesa, non un bordo
      const S = 16, cl = []; for (let j = 0; j + S <= h; j += S) for (let i = 0; i + S <= w; i += S) { let k = 0; for (let a = 0; a < S; a++) for (let q = 0; q < S; q++) k += D[(j + a) * w + i + q]; if (k > 58) cl.push([i + S / 2, h - j - S / 2, k]); } P.hero.root.visible = true; return { cl, tot: cl.reduce((a, q) => a + q[2], 0), y };
    }, [x, z, +lim]);
    if (r.cl.length) { out.push([x, z, r.y, r.tot, r.cl]); }
  }
  out.sort((a, q) => q[3] - a[3]); console.log(`Reparto ${id}: ${pts.length} inquadrature, instabili ${out.length}`); for (const [x, z, y, tot, cl] of out.slice(0, 9)) { const f = `/tmp/sf_${id}_${n++}.png`; await p.evaluate(([x, z, y]) => { const G = __G; G.player.place(x, y, z, 0); for (let i = 0; i < 30; i++) G.cam.update(1 / 20, G.player.pos, 0, 0, null); G.game.render(1, 0); }, [x, z, y]); await p.screenshot({ path: f }); console.log(`   ${x.toFixed(1)},${z.toFixed(1)} pixel ${tot} riquadri ${cl.sort((a, q) => q[2] - a[2]).slice(0, 5).map((q) => q.join('/')).join(' ')} → ${f}`); }
}
await b.close(); void fs;
