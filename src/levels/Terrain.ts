// Il negozio attorno alle stanze, alla loro stessa quota: gradoni, altri salotti, corridoi. Il giocatore è dentro un edificio, non su pedane sospese.
// Il vuoto resta solo dove si deve poter cadere: accanto ai bordi aperti e sotto i salti.
import type { Kit } from './Kit';
import type { Solid } from './LevelBuilder';
import { shade } from './LevelBuilder';
import type { BackKind } from './Backdrop';
import { pieces, type DressKind } from './Dresser';
import { C } from '../graphics/MeshFactory';
import type { TexName } from '../graphics/Tex';
import { dirAng, rng, type Dir } from '../core/util';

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
  // ── 4. superfici e alzate, fuse a strisce ──
  const col = (i: number, j: number) => K.top[Math.floor(noise(i + 40, j) * K.top.length) % K.top.length];
  for (let j = 0; j < D; j++) for (let i = 0; i < W; ) { const k = at(i, j); if (inner[k] === 1 || H[k] === NONE || (inner[k] === 2)) { i++; continue; } const h = H[k], c = col(i, j); let e = i + 1; while (e < W && e - i < 9 && !inner[at(e, j)] && H[at(e, j)] === h && col(e, j) === c) e++; const x0 = X0 + i * S, z0 = Z0 + j * S; b.shape(x0, z0).quad(x0, z0, X0 + e * S, z0 + S, h - 0.02, shade(c[0], 0.74 + ((i * 7 + j * 13) % 5) * 0.012), { t: c[1] }); i = e; }
  const rise = (x: number, z: number, w: number, d: number, lo: number, hi: number) => { const s = b.shape(x, z); s.box(w, hi - lo, d, K.side, x, lo, z, { b: -1, t: K.st, sh: 0.45 }); if (hi - lo > 0.35) s.box(w + 0.02, 0.09, d + 0.12, shade(K.side, 1.35), x, hi - 0.07, z, { b: -1, t: K.st }); };
  const low = (n: number, h: number) => (H[n] === NONE ? h - 6.5 : H[n]);
  for (let j = 0; j < D - 1; j++) for (let i = 0; i < W; ) { const k = at(i, j), n = at(i, j + 1), h = H[k]; if (h === NONE || low(n, h) > h - 0.12) { i++; continue; } const lo = low(n, h); let e = i + 1; while (e < W && e - i < 9 && H[at(e, j)] === h && low(at(e, j + 1), h) === lo && !!inner[at(e, j)] === !!inner[k]) e++; rise(X0 + ((i + e) / 2) * S, Z0 + (j + 1) * S - 0.06, (e - i) * S, 0.12, lo, h); i = e; }
  for (let i = 0; i < W; i++) for (let j = 0; j < D; ) { const k = at(i, j), h = H[k]; let used = false; for (const s of [-1, 1]) { if (h === NONE || !ok(i + s, j)) continue; const lo = low(at(i + s, j), h); if (lo > h - 0.12) continue; let e = j + 1; while (e < D && e - j < 9 && H[at(i, e)] === h && low(at(i + s, e), h) === lo) e++; if (e > j + 1 || !used) { rise(X0 + (s > 0 ? i + 1 : i) * S - s * 0.06, Z0 + ((j + e) / 2) * S, 0.12, (e - j) * S, lo, h); used = true; } if (s > 0 || lo !== low(at(i + 1, j), h)) { /* le due facce hanno lunghezze diverse: si avanza di una cella */ } } j++; }
  // ── 5. arredo: altri salotti, a gruppi, rivolti verso chi guarda ──
  let n = 0; for (let t = 0; t < 3600 && n < 150; t++) {
    const i = (r() * W) | 0, j = (r() * D) | 0, k = at(i, j); if (inner[k] || H[k] === NONE || dist[k] > (t < 2600 ? 4 : 8)) continue; const x = X0 + (i + 0.5) * S, z = Z0 + (j + 0.5) * S, P = pieces(K.sets[(r() * K.sets.length) | 0], r), sw = r() < 0.2, hw = (sw ? P.d : P.w) / 2, hd = (sw ? P.w : P.d) / 2; let good = true; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const p = ix(x + a * (hw + 0.15)), q = iz(z + c * (hd + 0.15)); if (!ok(p, q) || inner[at(p, q)] || H[at(p, q)] !== H[k]) good = false; } if (!good) continue;
    let south = 99; for (let q = 1; q < 6; q++) if (ok(i, j - q) && inner[at(i, j - q)] === 1) { south = q * S - hd; break; } if (P.h > 1.3 && south < 2.2) continue; let hit = false; L.near(x, z, Math.max(hw, hd) + 0.3, (s) => { if (s.x1 > x - hw - 0.12 && s.x0 < x + hw + 0.12 && s.z1 > z - hd - 0.12 && s.z0 < z + hd + 0.12 && s.y1 > H[k] + 0.1 && s.y0 < H[k] + 2) hit = true; }); if (hit) continue;
    const d: Dir = sw ? (r() < 0.5 ? 'E' : 'W') : 'S'; b.prop(P.g, x, z, { y: H[k], r: dirAng(d) + (r() - 0.5) * 0.16, solid: [hw, hd, P.h * 0.9] }); n++;
  }
  void C; return (x: number, z: number, R: number) => { for (let j = iz(z - R); j <= iz(z + R); j++) for (let i = ix(x - R); i <= ix(x + R); i++) if (ok(i, j) && pit[at(i, j)]) return true; return false; };
}
