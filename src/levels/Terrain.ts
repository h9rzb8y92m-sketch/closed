// Il negozio attorno alle stanze, alla loro stessa quota: gradoni, altri salotti, corridoi. Il giocatore è dentro un edificio, non su pedane sospese.
// Il vuoto resta solo dove si deve poter cadere: accanto ai bordi aperti e sotto i salti.
import type { Kit } from './Kit';
import type { Solid } from './LevelBuilder';
import { shade } from './LevelBuilder';
import type { BackKind } from './Backdrop';
import { pieces, type DressKind } from './Dresser';
import { C } from '../graphics/MeshFactory';
import type { TexName } from '../graphics/Tex';
import { DV, dirAng, rng, type Dir, type Rect } from '../core/util';

interface Look { top: [number, TexName][]; side: number; st: TexName; sets: DressKind[] }
const LOOK: Record<BackKind, Look> = {
  show: { top: [[0xc79a62, 'wood'], [0xb58850, 'wood'], [0x8f86a8, 'carpet'], [0xd8c9a6, 'marble']], side: 0x8a5f3a, st: 'wood', sets: ['living', 'living', 'bed'] },
  garden: { top: [[0x79b552, 'grass'], [0x6aa648, 'grass'], [0x8cc05c, 'grass'], [0xcfc0a0, 'stone']], side: 0xa98a63, st: 'stone', sets: ['garden', 'garden', 'patio'] },
  work: { top: [[0x8b949c, 'concrete'], [0x7d868e, 'concrete'], [0x9aa2a8, 'metal']], side: 0x6d7a86, st: 'metal', sets: ['work', 'work', 'depot'] },
  food: { top: [[0xe8d3b0, 'marble'], [0xd9b88a, 'wood'], [0xe0c39a, 'marble']], side: 0xa8553f, st: 'brick', sets: ['kitchen', 'diner'] },
  light: { top: [[0x4e4a72, 'carpet'], [0x5a5482, 'carpet'], [0x443f66, 'marble']], side: 0x35325a, st: 'damask', sets: ['dark', 'dark', 'bed'] },
  depot: { top: [[0x92959a, 'concrete'], [0x868a90, 'concrete']], side: 0x5f6670, st: 'metal', sets: ['depot'] },
  kids: { top: [[0x9ad0e8, 'carpet'], [0xf6c85f, 'carpet'], [0xf2a7b8, 'carpet'], [0xb7e3a0, 'carpet']], side: 0xe08aa0, st: 'paint', sets: ['kids', 'kids', 'xmas'] },
  office: { top: [[0x6f748c, 'carpet'], [0x7a7f98, 'carpet'], [0x8a5a34, 'wood']], side: 0x4a4f66, st: 'wood', sets: ['office'] },
};
const FLOORS = new Set(['check', 'wood', 'stone', 'turf', 'plain', 'sand', 'ice', 'asphalt', 'tile', 'slab', 'concrete', 'snow', 'carpet', 'herring', 'diamond', 'plate', 'stair']);
const S = 1.25, NONE = -99;

export function terrain(b: Kit, kind: BackKind) {
  const L = b.L, K = LOOK[kind], fl = L.solids.filter((s) => FLOORS.has(s.tag ?? '')), r = rng(L.id * 71 + 5), M = 15;
  const X0 = Math.min(...fl.map((s) => s.x0)) - M, X1 = Math.max(...fl.map((s) => s.x1)) + M, Z0 = Math.min(...fl.map((s) => s.z0)) - M, Z1 = Math.max(...fl.map((s) => s.z1)) + M, W = Math.ceil((X1 - X0) / S), D = Math.ceil((Z1 - Z0) / S);
  const ix = (x: number) => Math.floor((x - X0) / S), iz = (z: number) => Math.floor((z - Z0) / S), at = (i: number, j: number) => j * W + i, ok = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < D;
  const H = new Float32Array(W * D).fill(NONE), inner = new Uint8Array(W * D), pit = new Uint8Array(W * D), lift = L.dyn.filter((s) => (s.x1 - s.x0) * (s.z1 - s.z0) > 2.2 && s.y1 - s.y0 < 2.2 && s.ref);
  const under = (x: number, z: number, list: Solid[]) => { let y = NONE; for (const s of list) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && (y === NONE || s.y1 < y)) y = s.y1; return y; };
  // ── 1. dove si cammina ──
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = X0 + (i + 0.5) * S, z = Z0 + (j + 0.5) * S, y = under(x, z, fl); if (y > NONE) { H[at(i, j)] = y - 0.75; inner[at(i, j)] = 1; } }
  for (const q of L.zones) if (q.kind === 'water' || q.kind === 'oil') for (let j = iz(q.r[1]); j <= iz(q.r[3]); j++) for (let i = ix(q.r[0]); i <= ix(q.r[2]); i++) if (ok(i, j) && !inner[at(i, j)]) { H[at(i, j)] = q.y1 - 0.35; inner[at(i, j)] = 2; }
  // ── 2. dove si cade: bordi senza parete e tratti del percorso senza pavimento ──
  const dig = (x: number, z: number, R: number) => { for (let j = iz(z - R); j <= iz(z + R); j++) for (let i = ix(x - R); i <= ix(x + R); i++) if (ok(i, j) && !inner[at(i, j)] && Math.hypot(X0 + (i + 0.5) * S - x, Z0 + (j + 0.5) * S - z) < R) pit[at(i, j)] = 1; };
  for (const s of fl) { if (s.tag === 'stair') continue; for (const [ax, az, bx, bz, nx, nz] of [[s.x0, s.z0, s.x1, s.z0, 0, -1], [s.x0, s.z1, s.x1, s.z1, 0, 1], [s.x0, s.z0, s.x0, s.z1, -1, 0], [s.x1, s.z0, s.x1, s.z1, 1, 0]]) { const n = Math.max(1, Math.round((Math.abs(bx - ax) + Math.abs(bz - az)) / 0.6)); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (L.blocked(x + nx * 0.2, z + nz * 0.2, s.y1, 0.12, 0.35) || L.floorAt(x + nx * 0.4, z + nz * 0.4, s.y1 + 1.2) > s.y1 - 6) continue; dig(x + nx * 0.6, z + nz * 0.6, 3.3); } } }
  for (let q = 1; q < L.route.length; q++) { const [ax, az] = L.route[q - 1], [bx, bz] = L.route[q], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5); if (n > 60) continue; for (let t = 0; t <= n; t++) { const x = ax + ((bx - ax) * t) / n, z = az + ((bz - az) * t) / n; if (under(x, z, fl) === NONE && under(x, z, lift) === NONE && !(ok(ix(x), iz(z)) && inner[at(ix(x), iz(z))])) dig(x, z, 3.6); } }
  // ── 3. la quota si propaga dalle stanze verso l'esterno; più ci si allontana, più il terreno fa gradoni ──
  const dist = new Float32Array(W * D).fill(1e9), Q: number[] = []; for (let k = 0; k < H.length; k++) if (inner[k]) { dist[k] = 0; Q.push(k); }
  for (let h = 0; h < Q.length; h++) { const k = Q[h], i = k % W, j = (k / W) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = j + dj; if (!ok(a, c)) continue; const n = at(a, c); if (dist[n] < 1e8) continue; dist[n] = dist[k] + 1; H[n] = inner[k] ? (inner[k] === 2 ? H[k] + 0.35 : H[k] + 0.71) : H[k]; Q.push(n); } }
  const lump = new Map<string, number>(), noise = (i: number, j: number) => { const k = `${i >> 2},${j >> 2}`; let v = lump.get(k); if (v === undefined) lump.set(k, (v = r())); return v; }, base = H.slice();
  for (let k = 0; k < H.length; k++) { if (inner[k]) continue; const i = k % W, j = (k / W) | 0, d = dist[k]; if (pit[k] || d > 11) { H[k] = NONE; continue; } if (d > 2) { let s = 0; for (let t = 1; t < 9 && !s; t++) { if (ok(i, j - t) && inner[at(i, j - t)]) s = -1; else if (ok(i, j + t) && inner[at(i, j + t)]) s = 1; } const v = noise(i, j); H[k] = base[k] + (s < 0 ? (v < 0.45 ? -0.5 : v < 0.7 ? -1 : 0) : v < 0.35 ? 0.5 : v < 0.55 ? 1 : 0); } }
  // le fessure fra due pavimenti vicini (la soglia fra una scala e la stanza) restano aperte
  const open: { x0: number; z0: number; x1: number; z1: number; y1: number; dy?: number }[] = [...fl]; for (const a of fl) for (const c of fl) { if (a === c || (a.tag === 'stair' && c.tag === 'stair') || Math.abs(a.y1 - c.y1) > 1.3) continue; const gx = c.x0 - a.x1, gz = c.z0 - a.z1, z0 = Math.max(a.z0, c.z0), z1 = Math.min(a.z1, c.z1), x0 = Math.max(a.x0, c.x0), x1 = Math.min(a.x1, c.x1); if (gx > 0 && gx < 0.85 && z1 - z0 > 0.3) open.push({ x0: a.x1, x1: c.x0, z0, z1, y1: Math.min(a.y1, c.y1), dy: Math.abs(a.y1 - c.y1) }); if (gz > 0 && gz < 0.85 && x1 - x0 > 0.3) open.push({ z0: a.z1, z1: c.z0, x0, x1, y1: Math.min(a.y1, c.y1), dy: Math.abs(a.y1 - c.y1) }); }
  // soglie: la fessura fra due stanze, o fra una scala e la stanza, si chiude con un listello su cui si cammina davvero
  for (const o of open.slice(fl.length)) { if (o.dy! > 0.62 || Math.max(o.x1 - o.x0, o.z1 - o.z0) < 0.9) continue; const w = o.x1 - o.x0, d = o.z1 - o.z0, x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2; L.addSolid({ x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1, y0: o.y1 - 0.7, y1: o.y1, on: true, tag: 'sill' }); b.shape(x, z).box(w, 0.6, d, shade(K.side, 1.15), x, o.y1 - 0.606, z, { b: -1, t: 'wood', sh: 0.3 }); }
  const minus = (P: Rect[], list: typeof open) => { for (const s of list) { const O: Rect[] = []; for (const r of P) { if (s.x1 <= r[0] || s.x0 >= r[2] || s.z1 <= r[1] || s.z0 >= r[3]) { O.push(r); continue; } if (s.z0 > r[1]) O.push([r[0], r[1], r[2], s.z0]); if (s.z1 < r[3]) O.push([r[0], s.z1, r[2], r[3]]); const a = Math.max(r[1], s.z0), c = Math.min(r[3], s.z1); if (s.x0 > r[0]) O.push([r[0], a, s.x0, c]); if (s.x1 < r[2]) O.push([s.x1, a, r[2], c]); } P = O; } return P.filter((r) => r[2] - r[0] > 0.02 && r[3] - r[1] > 0.02); };
  // ── 4. superfici e alzate, fuse a strisce ──
  const col = (i: number, j: number) => K.top[Math.floor(noise(i + 40, j) * K.top.length) % K.top.length];
  for (let j = 0; j < D; j++) for (let i = 0; i < W; ) { const k = at(i, j); if (inner[k] === 1 || H[k] === NONE || (inner[k] === 2)) { i++; continue; } const h = H[k], c = col(i, j); let e = i + 1; while (e < W && e - i < 9 && !inner[at(e, j)] && H[at(e, j)] === h && col(e, j) === c) e++; const x0 = X0 + i * S, z0 = Z0 + j * S; const dim = shade(c[0], 0.74 + ((i * 7 + j * 13) % 5) * 0.012); for (const r of minus([[x0, z0, X0 + e * S, z0 + S]], open.filter((o) => o.y1 < h - 0.1 && o.y1 > h - 7))) b.shape(x0, z0).quad(...r, h - 0.02, dim, { t: c[1] }); i = e; }
  const rise = (x: number, z: number, w: number, d: number, lo: number, hi: number) => { if (open.some((o) => o.y1 < hi - 0.1 && o.y1 > hi - 7 && x > o.x0 + 0.05 && x < o.x1 - 0.05 && z > o.z0 + 0.05 && z < o.z1 - 0.05)) return; /* dentro una stanza più bassa ci pensa la sua parete */ const s = b.shape(x, z); s.box(w, hi - lo, d, K.side, x, lo, z, { b: -1, t: K.st, sh: 0.45 }); if (hi - lo > 0.35) s.box(w + 0.02, 0.09, d + 0.12, shade(K.side, 1.35), x, hi - 0.07, z, { b: -1, t: K.st }); };
  const low = (n: number, h: number) => (H[n] === NONE ? h - 6.5 : H[n]);
  for (let j = 0; j < D - 1; j++) for (let i = 0; i < W; ) { const k = at(i, j), n = at(i, j + 1), h = H[k]; if (h === NONE || low(n, h) > h - 0.12) { i++; continue; } const lo = low(n, h); let e = i + 1; while (e < W && e - i < 9 && H[at(e, j)] === h && low(at(e, j + 1), h) === lo && !!inner[at(e, j)] === !!inner[k]) e++; rise(X0 + ((i + e) / 2) * S, Z0 + (j + 1) * S - 0.06, (e - i) * S, 0.12, lo, h); i = e; }
  for (let i = 0; i < W; i++) for (let j = 0; j < D; ) { const k = at(i, j), h = H[k]; let used = false; for (const s of [-1, 1]) { if (h === NONE || !ok(i + s, j)) continue; const lo = low(at(i + s, j), h); if (lo > h - 0.12) continue; let e = j + 1; while (e < D && e - j < 9 && H[at(i, e)] === h && low(at(i + s, e), h) === lo) e++; if (e > j + 1 || !used) { rise(X0 + (s > 0 ? i + 1 : i) * S - s * 0.06, Z0 + ((j + e) / 2) * S, 0.12, (e - j) * S, lo, h); used = true; } if (s > 0 || lo !== low(at(i + 1, j), h)) { /* le due facce hanno lunghezze diverse: si avanza di una cella */ } } j++; }
  // ── 5. arredo: altri salotti, a gruppi, rivolti verso chi guarda ──
  let n = 0; for (let t = 0; t < 3600 && n < 150; t++) {
    const i = (r() * W) | 0, j = (r() * D) | 0, k = at(i, j); if (inner[k] || H[k] === NONE || dist[k] > (t < 2600 ? 4 : 8)) continue; const x = X0 + (i + 0.5) * S, z = Z0 + (j + 0.5) * S, P = pieces(K.sets[(r() * K.sets.length) | 0], r), sw = r() < 0.2, hw = (sw ? P.d : P.w) / 2, hd = (sw ? P.w : P.d) / 2; let good = true; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const p = ix(x + a * (hw + 0.15)), q = iz(z + c * (hd + 0.15)); if (!ok(p, q) || inner[at(p, q)] || H[at(p, q)] !== H[k]) good = false; } if (!good) continue;
    let south = 99; for (let q = 1; q < 6; q++) if (ok(i, j - q) && inner[at(i, j - q)] === 1) { south = q * S - hd; break; } if (P.h > 1.3 && south < 2.2) continue; let hit = false; L.near(x, z, Math.max(hw, hd) + 0.3, (s) => { if (s.x1 > x - hw - 0.12 && s.x0 < x + hw + 0.12 && s.z1 > z - hd - 0.12 && s.z0 < z + hd + 0.12 && s.y1 > H[k] + 0.1 && s.y0 < H[k] + 2) hit = true; }); if (hit) continue;
    const d: Dir = sw ? (r() < 0.5 ? 'E' : 'W') : 'S'; b.prop(P.g, x, z, { y: H[k], r: dirAng(d) + (r() - 0.5) * 0.16, solid: [hw, hd, P.h * 0.9] }); n++;
  }
  // ── 6. confini: dove si vede il negozio ma non c'è un pavimento vero non si passa. Il vuoto resta aperto ──
  const block = new Uint8Array(W * D), near = (i: number, j: number, f: (k: number) => boolean) => { for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if ((a || c) && ok(i + a, j + c) && f(at(i + a, j + c))) return true; return false; };
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const k = at(i, j); if (!inner[k]) block[k] = H[k] === NONE ? 0 : 1; else if (inner[k] === 1 && near(i, j, (n) => !inner[n] && H[n] !== NONE) && !near(i, j, (n) => inner[n] === 2 || (!inner[n] && H[n] === NONE))) block[k] = 1; }
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    if (!block[at(i, j)]) continue; let e = i; while (e < W && block[at(e, j)]) e++; let q = j + 1; for (; q < D; q++) { let full = true; for (let a = i; a < e && full; a++) if (!block[at(a, q)]) full = false; if (!full) break; } for (let c = j; c < q; c++) for (let a = i; a < e; a++) block[at(a, c)] = 0;
    for (const r of minus([[X0 + i * S, Z0 + j * S, X0 + e * S, Z0 + q * S]], open)) L.addLimit(...r);
  }
  // ── 7. corrimano: di lato dalle scale non si cade, e il motivo si vede. Restano aperte solo dove il percorso le attraversa ──
  for (const f of b.flights) {
    const [dx, dz] = DV[f.d], len = f.n * f.run, A = Math.atan2(f.y1 - f.y0, len), up = f.y1 > f.y0 ? 0.12 : 0.37; if (f.n < 3) continue;
    for (const q of [-1, 1]) {
      const ox = dz ? q * (f.w / 2) : 0, oz = dx ? q * (f.w / 2) : 0, sx = Math.sign(ox), sz = Math.sign(oz); let solid = 0; const N = 10; for (let i = 0; i < N; i++) { const t = ((i + 0.5) / N) * len; if (L.blocked(f.x + dx * t + ox + sx * 0.25, f.z + dz * t + oz + sz * 0.25, f.y0 + ((f.y1 - f.y0) * t) / len, 0.2, 0.7)) solid++; }
      const ax = Math.min(f.x + ox, f.x + ox + dx * len), bx = Math.max(f.x + ox, f.x + ox + dx * len), az = Math.min(f.z + oz, f.z + oz + dz * len), bz = Math.max(f.z + oz, f.z + oz + dz * len); if (L.route.some((p, i) => { const o = L.route[i + 1]; if (!o) return false; for (let t = 0; t <= 1; t += 0.05) { const x = p[0] + (o[0] - p[0]) * t, z = p[1] + (o[1] - p[1]) * t; if (x > ax - 0.2 && x < bx + 0.2 && z > az - 0.2 && z < bz + 0.2) return Math.abs(dz ? o[0] - p[0] : o[1] - p[1]) > 1.2; } return false; })) continue;
      const y0 = Math.min(f.y0, f.y1) - 1, y1 = Math.max(f.y0, f.y1) + 4; if (dz) L.addLimit(sx > 0 ? bx : ax - 0.3, az, sx > 0 ? bx + 0.3 : ax, bz, y0, y1); else L.addLimit(ax, sz > 0 ? bz : az - 0.3, bx, sz > 0 ? bz + 0.3 : az, y0, y1);
      if (solid > 3) continue; const px = f.x + ox - sx * 0.1, pz = f.z + oz - sz * 0.1, m = Math.max(2, Math.round(len / 1.1)), Y = (t: number) => f.y0 + ((f.y1 - f.y0) * t) / len, wood = shade(K.side, 1.5);
      for (let i = 0; i <= m; i++) { const t = 0.12 + ((len - 0.24) * i) / m, x = px + dx * t, z = pz + dz * t; b.shape(x, z, 'cast').box(0.09, 0.98, 0.09, C.white, x, Y(t) + up - 0.24, z, { b: 0.015, t: 'wood' }).ball(0.075, wood, x, Y(t) + up + 0.78, z, { seg: 8, t: 'wood' }); }
      const L2 = Math.hypot(len - 0.24, ((f.y1 - f.y0) * (len - 0.24)) / len), cx = px + (dx * len) / 2, cz = pz + (dz * len) / 2, cy = Y(len / 2) + up; for (const [h, w, c] of [[0.68, 0.11, wood], [0.3, 0.06, C.white]] as const) b.shape(cx, cz, 'cast').box(dx ? L2 : w, 0.07, dx ? w : L2, c, cx, cy + h, cz, { b: 0.02, t: 'wood', rz: dx ? A * dx : 0, rx: dz ? -A * dz : 0 });
    }
  }
  L.ground = (x, z) => { const i = ix(x), j = iz(z); if (!ok(i, j)) return -Infinity; const k = at(i, j); return inner[k] || H[k] === NONE || open.some((o) => o.y1 < H[k] - 0.1 && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) ? -Infinity : H[k]; };
  return (x: number, z: number, R: number) => { for (let j = iz(z - R); j <= iz(z + R); j++) for (let i = ix(x - R); i <= ix(x + R); i++) if (ok(i, j) && pit[at(i, j)]) return true; return false; };
}
