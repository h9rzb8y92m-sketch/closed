// Prova di scorrevolezza: finge uno schermo a N Hz e conta quanti oggetti in movimento cambiano davvero posizione a ogni fotogramma.
// node tools/fluido.mjs [hz] [reparto] [turbo]
import { open, load } from './lib.mjs';
const [hz = '120', id = '1', tb = ''] = process.argv.slice(2); const { b, p } = await open({ w: 640, h: 360, url: 'http://localhost:5199/' + (tb ? '#turbo' : '') }); await load(p, +id, 4);
const r = await p.evaluate(async ([hz]) => {
  const G = __G, g = G.game, P = G.player, V = P.pos.constructor; g.silent = true; P.god = true; G.input.update = () => {}; const real = g.renderer.render.bind(g.renderer), seen = new Map(), v = new V(); let n = 0, snap = null, rec = false;
  g.renderer.render = (s, c) => { s.updateMatrixWorld(); if (rec) { snap = new Map(); s.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh) { v.setFromMatrixPosition(o.matrixWorld); snap.set(o, [v.x, v.y, v.z]); } }); snap.cam = c.position.toArray(); snap.hero = P.hero.root.position.toArray(); } };
  let t = 1000; g.last = 0; g.acc = 0; const S = []; for (let i = 0; i < hz * 4; i++) { t += 1000 / hz; G.input.x = Math.sin(i / hz * 1.3); G.input.z = Math.cos(i / hz * 0.9); rec = i > hz; g.frame(t); if (rec) S.push(snap); }
  // un oggetto "si muove" se fra due passi interi cambia di almeno 5 mm; è fluido se cambia anche fra un fotogramma e l'altro
  let mov = 0, still = 0, jerk = 0; const k = Math.max(2, Math.round(hz / 60)); for (let i = k; i < S.length - k; i++) for (const [o, a] of S[i]) { const q = S[i - k].get(o), z = S[i - 1].get(o), w = S[i + 1].get(o); if (!q || !z || !w) continue; const big = Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]); if (big < 0.02 || big > 2) continue; mov++; const d1 = Math.hypot(a[0] - z[0], a[1] - z[1], a[2] - z[2]), d2 = Math.hypot(w[0] - a[0], w[1] - a[1], w[2] - a[2]); if (d1 < big * 0.08) still++; if (Math.abs(d1 - d2) > big * 0.6) jerk++; }
  const line = (n) => { let s = 0, m = 0; for (let i = 1; i < S.length; i++) { const a = S[i][n], q = S[i - 1][n], d = Math.hypot(a[0] - q[0], a[2] - q[2]); m++; if (d < 0.002) s++; } return `${s}/${m} fermi`; };
  // tempo di preparazione per fotogramma
  g.renderer.render = () => {}; let ms = 0; for (let i = 0; i < 600; i++) { t += 1000 / hz; const q = performance.now(); g.frame(t); ms += performance.now() - q; }
  return `misure di oggetti in moto ${mov}, fermi fra due fotogrammi ${(still / mov * 100).toFixed(1)}%, a strappi ${(jerk / mov * 100).toFixed(1)}% | personaggio ${line('hero')} | camera ${line('cam')} | ${(ms / 600).toFixed(2)} ms a fotogramma`;
}, [+hz]); console.log(hz + ' Hz, reparto ' + id + ':', r, 'errori', p.errs.length); await b.close();
