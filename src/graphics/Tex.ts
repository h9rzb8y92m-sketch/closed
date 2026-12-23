// Texture procedurali: un solo "sampler array" con legno, stoffa, cartone, pietra… generato all'avvio.
// RGB = variazione di colore (0.5 = neutro), A = altezza per il rilievo. Lo shader le proietta sui tre assi: niente UV nei modelli.
import * as THREE from 'three';
import { rng } from '../core/util';

const N = 256, M = N - 1;
/** nome → [ripetizioni al metro, rilievo] */
const DEF = {
  paint: [0.5, 0.0018], wood: [0.42, 0.012], fabric: [1.3, 0.016], plush: [0.8, 0.03], card: [0.6, 0.012], metal: [0.6, 0.005], concrete: [0.24, 0.02], marble: [0.4, 0.004],
  grass: [0.5, 0.05], sand: [0.36, 0.03], carpet: [0.6, 0.014], stripes: [0.42, 0.006], damask: [0.55, 0.008], brick: [0.5, 0.035], stone: [0.42, 0.04], leaf: [0.9, 0.05],
  snow: [0.34, 0.03], plastic: [0.4, 0.003], asphalt: [0.5, 0.03], leather: [1.1, 0.02], paper: [0.7, 0.006], pegboard: [0.8, 0.02], bark: [0.7, 0.05], tartan: [0.7, 0.012],
} as const;
export type TexName = keyof typeof DEF;
export const TEX_ID = Object.fromEntries(Object.keys(DEF).map((k, i) => [k, i])) as Record<TexName, number>;

/** Rumore a valori, ripetibile ai bordi. */
function noiseMap(freq: number, seed: number) {
  const r = rng(seed), g = new Float32Array(freq * freq).map(() => r()), o = new Float32Array(N * N), s = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) { const fy = (y / N) * freq, y0 = fy | 0, ty = s(fy - y0), y1 = (y0 + 1) % freq; for (let x = 0; x < N; x++) { const fx = (x / N) * freq, x0 = fx | 0, tx = s(fx - x0), x1 = (x0 + 1) % freq; const a = g[y0 * freq + x0], b = g[y0 * freq + x1], c = g[y1 * freq + x0], d = g[y1 * freq + x1]; o[y * N + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty; } }
  return o;
}
function cellMap(n: number, seed: number) { // distanza dal bordo della cella (Voronoi ripetibile) e identificativo
  const r = rng(seed), P = Array.from({ length: n * n }, (_, i) => [((i % n) + 0.15 + r() * 0.7) / n, (((i / n) | 0) + 0.15 + r() * 0.7) / n, r()]), e = new Float32Array(N * N), id = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, cx = (u * n) | 0, cy = (v * n) | 0; let a = 9, b = 9, q = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = (cx + i + n) % n, gy = (cy + j + n) % n, p = P[gy * n + gx]; let dx = Math.abs(p[0] - u), dy = Math.abs(p[1] - v); if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy; const d = Math.hypot(dx, dy) * n; if (d < a) { b = a; a = d; q = p[2]; } else if (d < b) b = d; } e[y * N + x] = Math.min(1, (b - a) * 2.4); id[y * N + x] = q; }
  return [e, id];
}

let tex: THREE.DataArrayTexture | null = null;
export function detailTexture() {
  if (tex) return tex; const names = Object.keys(DEF) as TexName[], data = new Uint8Array(N * N * 4 * names.length);
  const A = noiseMap(4, 1), B = noiseMap(12, 2), D = noiseMap(40, 3), E = noiseMap(128, 4), [c1, i1] = cellMap(5, 5), [c2, i2] = cellMap(22, 6), at = (m: Float32Array, x: number, y: number) => m[((y & M) << 8) | (x & M)], S = Math.sin, T = Math.PI * 2, cl = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  type P = [number, number, number, number]; const g = (v: number, h = v, w = 0): P => [v + w, v, v - w, h];
  const K: Record<TexName, (x: number, y: number, u: number, v: number) => P> = {
    paint: (x, y) => g(0.5 + (at(A, x, y) - 0.5) * 0.06 + (at(D, x, y) - 0.5) * 0.035, at(D, x, y)),
    wood: (x, y, u, v) => { const w = at(A, x, y) * 9 + at(B, x >> 1, y) * 1.6, r = S((v * 9 + w * 0.42) * T), f = at(E, x >> 4, y * 3), k = cl(Math.abs(S(v * T * 2 + w)) * 6 - 5) * 0.5, n = 0.5 + r * 0.055 + (f - 0.5) * 0.17 - k * 0.07 + (at(A, x, y) - 0.5) * 0.09; void u; return g(n, 0.5 + r * 0.2 + (f - 0.5) * 0.5, 0.012); },
    fabric: (x, y) => { const a = (x >> 2) & 1, b = (y >> 2) & 1, q = a ^ b, t = q ? ((x & 3) - 1.5) / 3 : ((y & 3) - 1.5) / 3, n = 0.5 + (q ? 0.05 : -0.04) - Math.abs(t) * 0.1 + (at(E, x, y) - 0.5) * 0.12 + (at(B, x, y) - 0.5) * 0.08; return g(n, 0.6 - Math.abs(t)); },
    plush: (x, y) => { const e = at(c2, x, y), n = 0.42 + e * 0.13 + (at(E, x, y) - 0.5) * 0.14; return g(n, e); },
    card: (x, y) => { const l = S((y / N) * T * 40) * 0.5 + 0.5, f = at(E, x >> 2, y), s = at(E, x + 31, y + 77) > 0.93 ? -0.14 : 0; return g(0.49 + (l - 0.5) * 0.02 + (f - 0.5) * 0.09 + s + (at(A, x, y) - 0.5) * 0.08, l * 0.6, 0.008); },
    metal: (x, y) => g(0.5 + (at(E, x >> 5, y) - 0.5) * 0.07 + (at(D, x >> 4, y) - 0.5) * 0.05 + (at(A, x, y) - 0.5) * 0.07, at(E, x >> 5, y)),
    concrete: (x, y) => { const p = at(E, x, y) > 0.9 ? -0.13 : 0, k = cl(0.09 - at(c1, x, y)) * 2.2; return g(0.5 + (at(A, x, y) - 0.5) * 0.17 + (at(B, x, y) - 0.5) * 0.12 + (at(E, x, y) - 0.5) * 0.07 + p - k, 0.6 + p * 2 - k * 3 + (at(D, x, y) - 0.5) * 0.4); },
    marble: (x, y, u, v) => { const w = at(A, x, y) * 5 + at(B, x, y) * 1.4, a = Math.abs(S((u + v) * T + w * 1.6)), b = Math.abs(S((u * 2 - v) * T + w * 2.3 + 1)); return g(0.54 - cl(1 - a * 9) * 0.16 - cl(1 - b * 14) * 0.09 + (at(B, x, y) - 0.5) * 0.05, 0.5); },
    grass: (x, y) => { const b = at(E, x, y >> 2), d = at(D, x + 9, y), n = 0.45 + (b - 0.5) * 0.36 + (d - 0.5) * 0.16 + (at(A, x, y) - 0.5) * 0.14; return [n + (at(B, x, y) - 0.5) * 0.12, n + 0.03, n - 0.06, b]; },
    sand: (x, y, _u, v) => { const r = S((v * 7 + at(A, x, y) * 1.7) * T), e = at(E, x, y); return g(0.5 + r * 0.035 + (e - 0.5) * 0.15 + (at(B, x, y) - 0.5) * 0.06, 0.5 + r * 0.32 + (e - 0.5) * 0.3, 0.01); },
    carpet: (x, y) => { const e = at(c2, x * 2, y * 2), n = 0.4 + e * 0.13 + (at(E, x, y) - 0.5) * 0.17 + (at(B, x, y) - 0.5) * 0.09; return g(n, e); },
    stripes: (x, y, u, v) => { const k = (u * 8) % 1, s = k < 0.5 ? 0.055 : -0.045, l = Math.abs(k - 0.5) < 0.03 || k < 0.03 ? -0.09 : 0, m = Math.hypot(((u * 8) % 1) - 0.25, ((v * 8) % 1) - 0.5) < 0.1 ? 0.09 : 0; return g(0.5 + s + l + m + (at(E, x, y) - 0.5) * 0.05, 0.5 + m); },
    damask: (x, y, u, v) => { const o = ((v * 4) | 0) & 1 ? 0.5 : 0, a = (((u * 4 + o) % 1) - 0.5) * 2, b = (((v * 4) % 1) - 0.5) * 2, r = Math.hypot(a, b * 0.8), t = Math.atan2(b, a), p = r < 0.55 + S(t * 4) * 0.2 ? 0.08 : 0, q = r < 0.24 ? -0.12 : 0, d = Math.abs(Math.abs(a) + Math.abs(b) - 1) < 0.05 ? 0.06 : 0; return g(0.47 + p + q + d + (at(E, x, y) - 0.5) * 0.05, 0.4 + p * 4); },
    brick: (x, y, u, v) => { const row = (v * 8) | 0, a = (u * 4 + (row & 1) * 0.5) % 1, b = (v * 8) % 1, m = a < 0.045 || b < 0.09, id = at(E, (((u * 4 + (row & 1) * 0.5) | 0) * 37) & M, row * 53); return m ? g(0.6, 0.1) : g(0.44 + id * 0.12 + (at(D, x, y) - 0.5) * 0.12, 0.7 + (at(D, x, y) - 0.5) * 0.3); },
    stone: (x, y) => { const e = at(c1, x, y), k = cl(0.14 - e) * 3; return g(0.46 + at(i1, x, y) * 0.1 - k * 0.55 + (at(D, x, y) - 0.5) * 0.12 + (at(B, x, y) - 0.5) * 0.08, 0.75 - k * 1.6 + (at(D, x, y) - 0.5) * 0.3); },
    leaf: (x, y) => { const e = at(c2, x, y), n = 0.36 + e * 0.22 + (at(i2, x, y) - 0.5) * 0.18; return [n - 0.01, n + 0.03, n - 0.05, e]; },
    snow: (x, y) => { const s = at(E, x, y) > 0.95 ? 0.08 : 0, n = 0.5 + (at(A, x, y) - 0.5) * 0.07 + (at(B, x, y) - 0.5) * 0.05; return [n - 0.012 + s, n + s, n + 0.014 + s, at(B, x, y)]; },
    plastic: (x, y) => { const s = cl(at(E, x >> 3, y) * 9 - 8.3) * 0.05; return g(0.5 + (at(A, x, y) - 0.5) * 0.04 + s, 0.5); },
    asphalt: (x, y) => { const e = at(E, x, y); return g(0.48 + (e - 0.5) * 0.34 + (at(A, x, y) - 0.5) * 0.12, e); },
    leather: (x, y) => { const e = at(c2, x, y); return g(0.44 + Math.min(e, 0.4) * 0.16 + (at(B, x, y) - 0.5) * 0.1, Math.min(e, 0.5) * 2); },
    paper: (x, y, u, v) => { const d = Math.hypot(((u * 12) % 1) - 0.5, ((v * 12) % 1) - 0.5) < 0.2 ? 0.07 : 0; return g(0.49 + d + (at(E, x, y) - 0.5) * 0.06, 0.5); },
    pegboard: (x, y, u, v) => { const d = Math.hypot(((u * 8) % 1) - 0.5, ((v * 8) % 1) - 0.5) < 0.17; return d ? g(0.2, 0) : g(0.51 + (at(E, x >> 3, y) - 0.5) * 0.06, 0.8); },
    bark: (x, y) => { const e = at(D, x, y >> 3), f = at(E, x, y >> 2); return g(0.42 + (e - 0.5) * 0.3 + (f - 0.5) * 0.2, e); },
    tartan: (x, y, u, v) => { const b = (t: number) => { const k = (t * 4) % 1; return k < 0.32 ? 0.09 : k > 0.44 && k < 0.5 ? -0.12 : k > 0.62 && k < 0.68 ? 0.13 : 0; }; const w = ((x + y) & 3) < 2 ? 0.015 : -0.015; return g(0.47 + b(u) + b(v) + w + (at(E, x, y) - 0.5) * 0.06, 0.5 + w * 8); },
  };
  let o = 0; for (const n of names) { const f = K[n]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = f(x, y, x / N, y / N); data[o++] = cl(p[0]) * 255; data[o++] = cl(p[1]) * 255; data[o++] = cl(p[2]) * 255; data[o++] = cl(p[3]) * 255; } }
  tex = new THREE.DataArrayTexture(data, N, N, names.length); tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}
export const TEX_SCALE = new Float32Array(Object.values(DEF).map((d) => d[0]));
export const TEX_BUMP = new Float32Array(Object.values(DEF).map((d) => d[1]));
