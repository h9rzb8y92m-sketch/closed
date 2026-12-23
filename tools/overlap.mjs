// Controllo planimetrie: pavimenti sovrapposti alla stessa quota e muri che attraversano una stanza non loro.
import { open, load } from './lib.mjs';
const { b, p } = await open({ w: 320, h: 200 }); let tot = 0;
for (let id = 1; id <= 8; id++) { await load(p, id, 0); const r = await p.evaluate(() => { const L = __G.level, seen = new Set(), S = []; for (let x = -60; x < 80; x += 1) for (let z = -90; z < 60; z += 1) L.near(x, z, 0.4, (s) => { if (!seen.has(s)) { seen.add(s); S.push(s); } });
  const W = S.filter((s) => s.tag === 'wall'), F = S.filter((s) => s.tag && !['wall', 'prop', 'sign', 'chest', 'rail', 'stair', 'plain', 'ball'].includes(s.tag) && (s.x1 - s.x0) * (s.z1 - s.z0) > 6), o = []; const q = (s) => `[${[s.x0, s.z0, s.x1, s.z1].map((v) => +v.toFixed(1))}] y${s.y1.toFixed(1)} ${s.tag}`;
  F.forEach((a, i) => F.slice(i + 1).forEach((c) => { const dx = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), dz = Math.min(a.z1, c.z1) - Math.max(a.z0, c.z0); if (dx > 0.4 && dz > 0.4 && Math.abs(a.y1 - c.y1) < 3.4) o.push(`PAVIMENTI ${q(a)} e ${q(c)}: ${dx.toFixed(1)}x${dz.toFixed(1)}`); }));
  for (const w of W) for (const f of F) { if (Math.abs(w.y0 + 0.5 - f.y1) > 1.2) continue; const dx = Math.min(w.x1, f.x1 - 0.6) - Math.max(w.x0, f.x0 + 0.6), dz = Math.min(w.z1, f.z1 - 0.6) - Math.max(w.z0, f.z0 + 0.6); if (dx > 0.05 && dz > 0.05 && Math.max(dx, dz) > 1.2) o.push(`MURO ${q(w)} dentro ${q(f)}`); } return o; }); tot += r.length; console.log(`Reparto ${id}: ${r.length}`); if (r.length) console.log('  ' + r.join('\n  ')); }
await b.close();
