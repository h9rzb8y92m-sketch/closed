// Mesh Factory: ogni arredo, oggetto e accessorio del gioco è generato qui, senza file 3D esterni.
// Convenzione: i modelli poggiano su y=0, sono centrati in x/z e guardano verso +z.
import * as THREE from 'three';
import { COLOR_TEX, Shape } from './Shape';
import type { TexName } from './Tex';
import { rng, TAU } from '../core/util';

export const C = {
  wood: 0xc98f54, woodL: 0xe6bd85, woodD: 0x8a5a34, walnut: 0x6b4426, white: 0xfbf7ef, cream: 0xf5e7c6, black: 0x2b2b35,
  grey: 0x9aa3ad, greyL: 0xcfd6dc, greyD: 0x5b6470, red: 0xe5484d, orange: 0xf58b3c, yellow: 0xffcc3d, green: 0x62bd5d, greenD: 0x2f7d4f,
  teal: 0x2ec4b6, blue: 0x3d8bfd, navy: 0x2b4a8b, sky: 0x7cc8f5, purple: 0x8e6bd8, pink: 0xf48fb1, sand: 0xf4dca6, card: 0xcf9f66,
  cardD: 0xa87a45, tape: 0xecd6a4, metal: 0xb8c2cc, gold: 0xffc94a, skin: 0xf6c9a0, ice: 0xdff3fb, glow: 0xfff3b0,
};
const BOOKS = [C.red, C.blue, C.yellow, C.green, C.teal, C.orange, C.purple, C.pink, C.white, C.navy];

for (const [t, k] of [['wood', ['wood', 'woodL', 'woodD', 'walnut']], ['card', ['card', 'cardD', 'tape']], ['metal', ['metal', 'grey', 'greyL', 'greyD']], ['sand', ['sand']]] as [TexName, (keyof typeof C)[]][]) for (const c of k) COLOR_TEX.set(C[c], t);
/** Di che cosa è fatto ogni modello (le parti in legno, metallo e cartone lo dicono già col colore). */
const MATS: Record<string, TexName> = {
  sofa: 'fabric', armc: 'fabric', ochair: 'fabric', pouf: 'plush', umb: 'fabric', sunbed: 'fabric', deck: 'fabric', roll: 'carpet', tun: 'carpet', plant: 'leaf', hedge: 'leaf', palmTop: 'leaf', palmT: 'bark', coco: 'bark', xtree: 'leaf', cact: 'leaf', dtree: 'bark', tumble: 'bark',
  float: 'plastic', raft: 'plastic', bball: 'plastic', washer: 'plastic', gift: 'paper', receipt: 'paper', ptag: 'paper', cart: 'card', pile: 'card', cball: 'card', cwall: 'card', tomb: 'stone', col: 'marble', fridge: 'metal', oven: 'metal', tray: 'metal', pan: 'metal', rails: 'metal', filing: 'metal', truck: 'metal', rack: 'metal', troll: 'metal',
  ward: 'wood', cab: 'wood', dress: 'wood', drawer: 'wood', night: 'wood', shelf: 'wood', desk: 'wood', count: 'wood', dint: 'wood', ctable: 'wood', bench: 'wood', rcart: 'wood', gclock: 'wood', stool: 'fabric', chair: 'fabric', chest: 'leather', marm: 'plastic', mhand: 'plastic', snowman: 'snow', mirror: 'plastic', cloud: 'snow', rope: 'fabric', bed: 'fabric', curtain: 'fabric', plush: 'plush', brick: 'brick', pic: 'paper', basket: 'fabric',
};
const matOf = (key: string) => { let b: TexName | null = null, n = 0; for (const k in MATS) if (k.length > n && key.startsWith(k)) { b = MATS[k]; n = k.length; } return b; };

type G = THREE.BufferGeometry;
const cache = new Map<string, G>();
const memo = (key: string, f: (s: Shape) => void): G => {
  let g = cache.get(key);
  if (!g) { const s = new Shape(); s.mat = matOf(key); f(s); g = s.build(); cache.set(key, g); }
  return g;
};
/** Libera la GPU quando si cambia reparto. */
export function clearMeshCache() { cache.forEach((g) => g.dispose()); cache.clear(); }
export const cacheSize = () => cache.size;

const legs4 = (s: Shape, w: number, d: number, h: number, c: number, r = 0.05) => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.cyl(r, r * 0.8, h, c, x * w, 0, z * d, { seg: 8 });
};

export const F = {
  // ───────────── soggiorno ─────────────
  shelf: (w = 2, h = 3, d = 0.6, c = C.wood, seed = 1) => memo(`shelf${w},${h},${d},${c},${seed}`, (s) => {
    const r = rng(seed), t = 0.1, n = Math.max(2, Math.round(h / 0.62));
    s.box(t, h, d, c, -w / 2 + t / 2, 0, 0).box(t, h, d, c, w / 2 - t / 2, 0, 0).box(w - t * 2, h, 0.06, c, 0, 0, -d / 2 + 0.03, { b: 0.01, sh: 0.3 });
    for (let i = 0; i <= n; i++) s.box(w - t * 2, 0.07, d - 0.04, c, 0, (i * (h - 0.07)) / n, 0.01, { b: 0.015 });
    const sh = (h - 0.07) / n;
    for (let i = 0; i < n; i++) {
      let x = -w / 2 + 0.16; const y = i * sh + 0.07;
      while (x < w / 2 - 0.25) {
        const k = r();
        if (k < 0.72) {
          const bw = 0.08 + r() * 0.09, bh = sh * (0.55 + r() * 0.28);
          s.box(bw, bh, d * 0.62, BOOKS[(r() * 10) | 0], x + bw / 2, y, 0.02, { b: 0.012, rz: r() < 0.14 ? -0.16 : 0 }); x += bw + 0.012;
        } else if (k < 0.84) { s.ball(0.12, BOOKS[(r() * 10) | 0], x + 0.15, y + 0.12, 0.05, { seg: 8 }); x += 0.34; }
        else if (k < 0.92) { s.box(0.28, sh * 0.6, d * 0.6, C.woodL, x + 0.16, y, 0.02); x += 0.36; }
        else x += 0.26;
      }
    }
  }),
  stool: (c = C.yellow) => memo(`stool${c}`, (s) => {
    s.cyl(0.34, 0.32, 0.12, c, 0, 0.52, 0, { seg: 18 }).cyl(0.3, 0.3, 0.03, C.white, 0, 0.62, 0, { seg: 18, sh: 0 });
    for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + 0.78; s.cyl(0.045, 0.035, 0.56, C.woodL, Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23, { rz: Math.cos(a) * 0.16, rx: -Math.sin(a) * 0.16, seg: 8 }); }
  }),
  officeChair: (c = C.blue) => memo(`ochair${c}`, (s) => {
    for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; s.box(0.42, 0.06, 0.09, C.greyD, Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2, { ry: -a }).ball(0.075, C.black, Math.cos(a) * 0.39, 0.075, Math.sin(a) * 0.39, { seg: 8 }); }
    s.cyl(0.05, 0.05, 0.34, C.metal, 0, 0.14, 0, { seg: 8 }).box(0.66, 0.14, 0.64, c, 0, 0.46, 0, { b: 0.06 });
    s.box(0.07, 0.4, 0.06, C.greyD, 0, 0.5, -0.33).box(0.6, 0.66, 0.12, c, 0, 0.76, -0.33, { b: 0.06, rx: -0.08 });
    for (const x of [-0.38, 0.38]) s.box(0.06, 0.24, 0.06, C.greyD, x, 0.52, 0).box(0.09, 0.05, 0.36, C.black, x, 0.74, 0.02);
  }),
  chair: (c = C.woodL, seat = C.red) => memo(`chair${c},${seat}`, (s) => {
    legs4(s, 0.24, 0.24, 0.48, c, 0.045);
    s.box(0.62, 0.09, 0.6, seat, 0, 0.47, 0, { b: 0.035 });
    for (const x of [-0.25, 0.25]) s.box(0.07, 0.72, 0.07, c, x, 0.5, -0.27, { rx: -0.07 });
    s.box(0.5, 0.13, 0.05, c, 0, 1.02, -0.31).box(0.5, 0.1, 0.05, c, 0, 0.78, -0.29);
  }),
  lampBase: (c = C.black) => memo(`lbase${c}`, (s) => { s.cyl(0.3, 0.36, 0.08, c, 0, 0, 0, { seg: 18 }).cyl(0.035, 0.035, 1.45, C.metal, 0, 0.06, 0, { seg: 8 }).ball(0.08, c, 0, 1.52, 0, { seg: 10 }); }),
  lampHead: (c = C.red) => memo(`lhead${c}`, (s) => {
    s.cyl(0.13, 0.32, 0.42, c, 0, -0.21, 0.24, { rx: -Math.PI / 2, seg: 16, open: true }).cyl(0.13, 0.13, 0.05, c, 0, -0.03, 0.02, { rx: -Math.PI / 2, seg: 14 });
    s.ball(0.17, C.glow, 0, 0, 0.3, { g: 1, seg: 10 }).disc(0.29, 0xfff6cf, 0, 0, 0.4, { g: 1, rx: 0, seg: 16 });
    s.ball(0.06, C.black, -0.12, 0.04, 0.42, { seg: 8 }).ball(0.06, C.black, 0.12, 0.04, 0.42, { seg: 8 });
    s.box(0.18, 0.05, 0.03, C.black, -0.13, 0.12, 0.42, { rz: -0.4 }).box(0.18, 0.05, 0.03, C.black, 0.13, 0.12, 0.42, { rz: 0.4 });
  }),
  coffeeTable: (w = 1.2, d = 0.8, c = C.woodL) => memo(`ctable${w},${d},${c}`, (s) => {
    legs4(s, w / 2 - 0.12, d / 2 - 0.12, 0.5, C.woodD, 0.055);
    s.box(w, 0.13, d, c, 0, 0.48, 0, { b: 0.05 }).box(w - 0.2, 0.05, d - 0.2, c, 0, 0.16, 0);
    s.box(0.3, 0.035, 0.22, C.red, -w * 0.18, 0.61, 0.05, { ry: 0.3, b: 0.008 }).cyl(0.07, 0.05, 0.13, C.teal, w * 0.24, 0.61, -0.08, { seg: 10 });
  }),
  nightstand: (c = C.white, k = C.teal) => memo(`night${c},${k}`, (s) => {
    s.box(0.86, 0.78, 0.7, c, 0, 0.12, 0, { b: 0.05 }); legs4(s, 0.33, 0.25, 0.14, C.woodL, 0.05);
    for (const y of [0.2, 0.52]) s.box(0.72, 0.27, 0.05, k, 0, y, 0.35, { b: 0.025 }).ball(0.045, C.gold, 0, y + 0.135, 0.4, { seg: 8 });
  }),
  dresser: (w = 1.5, h = 1.5, n = 3, c = C.white) => memo(`dress${w},${h},${n},${c}`, (s) => {
    s.box(w, 0.1, 0.9, c, 0, h - 0.1, 0).box(w, 0.1, 0.9, c, 0, 0, 0).box(0.1, h, 0.9, c, -w / 2 + 0.05, 0, 0).box(0.1, h, 0.9, c, w / 2 - 0.05, 0, 0).box(w - 0.03, h - 0.03, 0.06, C.greyD, 0, 0.015, -0.405);
    for (let i = 1; i < n; i++) s.box(w - 0.1, 0.05, 0.86, c, 0, (i * h) / n, 0);
  }),
  drawer: (w = 1.25, h = 0.36, len = 0.8, c = C.orange) => memo(`drawer${w},${h},${len},${c}`, (s) => {
    s.box(w, h, 0.09, c, 0, 0, len / 2, { b: 0.035 }).box(w - 0.12, 0.05, len, C.woodL, 0, 0.02, 0).box(0.05, h * 0.75, len, C.woodL, -w / 2 + 0.08, 0.02, 0).box(0.05, h * 0.75, len, C.woodL, w / 2 - 0.08, 0.02, 0);
    s.box(0.34, 0.05, 0.07, C.metal, 0, h * 0.45, len / 2 + 0.07, { b: 0.02 }).box(0.3, 0.14, 0.26, C.white, -0.2, 0.06, 0.1).box(0.25, 0.12, 0.2, C.red, 0.22, 0.06, -0.12);
  }),
  sofaBase: (c = C.teal, w = 2.4) => memo(`sofaB${c},${w}`, (s) => {
    s.box(w, 0.34, 1.0, c, 0, 0.12, 0, { b: 0.08 }); legs4(s, w / 2 - 0.2, 0.36, 0.14, C.woodD);
    for (const x of [-1, 1]) s.box(0.3, 0.62, 1.05, c, x * (w / 2 - 0.1), 0.14, 0, { b: 0.1 });
    s.box(w - 0.5, 0.05, 0.86, 0x7a2036, 0, 0.44, 0.02, { sh: 0 });
    const n = Math.round((w - 0.5) / 0.3);
    for (let i = 0; i < n; i++) s.cone(0.1, 0.2, C.white, -(w - 0.6) / 2 + (i + 0.5) * ((w - 0.6) / n), 0.46, 0.4, { seg: 6 });
  }),
  sofaTop: (c = C.teal, w = 2.4) => memo(`sofaT${c},${w}`, (s) => {
    // origine sul perno posteriore: la "mascella" ruota attorno allo schienale
    const cw = (w - 0.5) / 2;
    for (const x of [-1, 1]) s.box(cw - 0.03, 0.24, 0.88, c, (x * cw) / 2, 0, 0.5, { b: 0.09 });
    s.box(w - 0.1, 0.72, 0.3, c, 0, 0, -0.02, { b: 0.1 });
    s.box(0.44, 0.4, 0.16, C.yellow, -w * 0.24, 0.22, 0.24, { rx: -0.3, rz: 0.12, b: 0.07 }).box(0.44, 0.4, 0.16, C.pink, w * 0.24, 0.22, 0.24, { rx: -0.3, rz: -0.12, b: 0.07 });
    const n = Math.round((w - 0.5) / 0.3);
    for (let i = 0; i < n; i++) s.cone(0.1, 0.2, C.white, -(w - 0.6) / 2 + (i + 0.5) * ((w - 0.6) / n), -0.2, 0.86, { seg: 6, rx: Math.PI });
  }),
  sofa: (c = C.teal, w = 2.4): G => memo(`sofa${c},${w}`, (s) => { s.merge(F.sofaBase(c, w), new THREE.Matrix4()).merge(F.sofaTop(c, w), new THREE.Matrix4().makeTranslation(0, 0.48, -0.42)); }),
  armchair: (c = C.orange) => memo(`armc${c}`, (s) => {
    s.box(1.1, 0.36, 0.95, c, 0, 0.12, 0, { b: 0.09 }).box(0.76, 0.2, 0.78, c, 0, 0.42, 0.06, { b: 0.08 }).box(1.05, 0.8, 0.26, c, 0, 0.36, -0.4, { b: 0.1 });
    for (const x of [-0.5, 0.5]) s.box(0.24, 0.6, 0.95, c, x, 0.14, 0, { b: 0.09 });
  }),
  tv: () => memo('tv', (s) => {
    s.box(2.0, 0.42, 0.5, C.white, 0, 0.08, 0).box(0.9, 0.28, 0.04, C.teal, -0.48, 0.14, 0.25).box(0.9, 0.28, 0.04, C.orange, 0.48, 0.14, 0.25);
    s.box(1.5, 0.9, 0.08, C.black, 0, 0.62, -0.05).box(1.38, 0.78, 0.02, 0x4ea3d8, 0, 0.68, 0.0, { g: 0.85, b: 0.005 }).box(0.5, 0.06, 0.24, C.black, 0, 0.5, -0.05);
  }),
  picture: (c = C.teal, c2 = C.yellow, w = 1, h = 0.8) => memo(`pic${c},${c2},${w},${h}`, (s) => {
    s.box(w, h, 0.07, C.woodL, 0, 0, 0).box(w - 0.14, h - 0.14, 0.03, c, 0, 0.07, 0.04, { b: 0.005, sh: 0.3 }).ball(Math.min(w, h) * 0.17, c2, w * 0.14, h * 0.62, 0.05, { s: [1, 1, 0.15], seg: 12 }).extrude([[-w * 0.36, 0], [w * 0.1, 0], [-w * 0.14, h * 0.4]], 0.02, C.greenD, 0, 0.08, 0.055);
  }),
  basket: () => memo('basket', (s) => {
    s.cyl(0.36, 0.28, 0.36, C.woodL, 0, 0, 0, { seg: 12, open: true }).cyl(0.34, 0.28, 0.05, C.woodD, 0, 0.02, 0, { seg: 12 }).torus(0.36, 0.035, C.wood, 0, 0.36, 0, { rx: Math.PI / 2 });
    [C.red, C.blue, C.yellow, C.white].forEach((c, i) => s.box(0.05, 0.4, 0.3, c, -0.18 + i * 0.12, 0.1, 0, { rz: -0.15 + i * 0.08, b: 0.01 }));
  }),
  pendant: (c = C.red) => memo(`pend${c}`, (s) => { s.cyl(0.02, 0.02, 3, C.black, 0, 0.4, 0, { seg: 5 }).cyl(0.1, 0.42, 0.36, c, 0, 0.1, 0, { seg: 16, open: true }).ball(0.15, C.glow, 0, 0.12, 0, { g: 1, seg: 10 }); }),
  chandelier: (c = C.gold) => memo(`chand${c}`, (s) => {
    s.cyl(0.12, 0.2, 0.36, c, 0, 0.3, 0).ball(0.18, c, 0, 0.26, 0, { seg: 10 }).torus(0.75, 0.06, c, 0, 0.42, 0, { rx: Math.PI / 2, seg: 24 });
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; const x = Math.cos(a), z = Math.sin(a); s.box(0.66, 0.05, 0.05, c, x * 0.4, 0.4, z * 0.4, { ry: -a }).cyl(0.07, 0.07, 0.22, C.white, x * 0.75, 0.46, z * 0.75, { seg: 8 }).ball(0.08, C.glow, x * 0.75, 0.74, z * 0.75, { g: 1, seg: 8, s: [0.8, 1.3, 0.8] }).gem(0.09, C.ice, x * 0.75, 0.28, z * 0.75); }
    s.gem(0.16, C.ice, 0, 0.05, 0);
  }),
  // ───────────── tappeti ─────────────
  roll: (r = 0.8, len = 4, c = C.red, c2 = C.cream) => memo(`roll${r},${len},${c},${c2}`, (s) => {
    s.cyl(r, r, len, c, 0, -len / 2, 0, { seg: 22, sh: 0 });
    for (const x of [-0.42, 0.42]) s.cyl(r * 1.012, r * 1.012, len * 0.05, c2, 0, x * len - len * 0.025, 0, { seg: 22, sh: 0 });
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; s.box(r * 0.3, len * 0.7, 0.03, c2, Math.cos(a) * r, -len * 0.35, Math.sin(a) * r, { ry: -a + Math.PI / 2, b: 0.01, sh: 0 }); }
    for (const e of [-1, 1]) for (let i = 1; i < 5; i++) s.torus((r * i) / 5, 0.03, i % 2 ? c2 : c, 0, e * (len / 2 + 0.005), 0, { rx: Math.PI / 2, seg: 18 });
  }),
  tunnelHalf: (r = 1.15, len = 5, c = C.red, top = true) => memo(`tun${r},${len},${c},${top}`, (s) => {
    // guscio lungo x: metà superiore (sfumabile) o fianchi bassi
    const seg = 16, a0 = top ? 0.9 : 0, a1 = top ? Math.PI - 0.9 : 0.9;
    const arc = (R: number, from: number, to: number, col: number) => { for (let i = 0; i < seg; i++) { const a = from + ((to - from) * (i + 0.5)) / seg, w = (R * (to - from)) / seg; s.box(len, 0.1, w * 1.12, i % 4 === 0 ? C.cream : col, 0, Math.sin(a) * R - 0.05, Math.cos(a) * R, { rx: -a + Math.PI / 2, b: 0.01, sh: 0 }); } };
    arc(r, a0, a1, c); if (!top) arc(r, Math.PI - 0.9, Math.PI, c);
  }),
  // ───────────── giardino ─────────────
  umbrella: (c = C.red, c2 = C.white, open = true) => memo(`umb${c},${c2},${open}`, (s) => {
    if (open) {
      s.cyl(0.04, 0.04, 2.3, C.white, 0, 0, 0, { seg: 8 }).cyl(0.3, 0.34, 0.12, C.greyD, 0, 0, 0);
      for (let i = 0; i < 8; i++) s.cyl(0.02, 1.35, 0.5, i % 2 ? c : c2, 0, 1.85, 0, { seg: 1, a0: (i * TAU) / 8, al: TAU / 8, open: true });
      for (let i = 0; i < 8; i++) s.cyl(1.35, 1.38, 0.12, i % 2 ? c : c2, 0, 1.74, 0, { seg: 1, a0: (i * TAU) / 8, al: TAU / 8, open: true });
      s.ball(0.07, c, 0, 2.38, 0, { seg: 8 });
    } else {
      // chiuso, disteso lungo +z come una lancia
      s.push(0, 0, 0, 0, Math.PI / 2).cyl(0.04, 0.04, 1.0, C.white, 0, -1.2, 0, { seg: 8 });
      for (let i = 0; i < 6; i++) s.cyl(0.05, 0.24, 1.3, i % 2 ? c : c2, 0, -0.3, 0, { seg: 1, a0: (i * TAU) / 6, al: TAU / 6, open: true });
      s.cone(0.07, 0.35, C.metal, 0, 1.0, 0, { seg: 8 }).pop();
    }
  }),
  sunbed: (c = C.sky) => memo(`sunbed${c}`, (s) => { legs4(s, 0.36, 0.85, 0.3, C.white); s.box(0.9, 0.1, 1.5, c, 0, 0.3, 0.3).box(0.9, 0.1, 0.85, c, 0, 0.48, -0.75, { rx: 0.62 }).box(0.6, 0.12, 0.3, C.white, 0, 0.66, -0.9, { rx: 0.62, b: 0.05 }); }),
  deckHalf: (c = C.orange, back = true) => memo(`deck${c},${back}`, (s) => {
    for (const x of [-0.4, 0.4]) s.box(0.07, 1.4, 0.07, C.woodL, x, -0.1, 0);
    s.box(0.86, 0.07, 0.07, C.woodL, 0, 1.24, 0); if (back) s.box(0.72, 1.1, 0.03, c, 0, 0.12, 0, { b: 0.01, sh: 0 }).box(0.72, 0.14, 0.035, C.white, 0, 0.36, 0.001, { b: 0.01 }).box(0.72, 0.14, 0.035, C.white, 0, 0.8, 0.001, { b: 0.01 });
  }),
  palmTrunk: (h = 2.6) => memo(`palmT${h}`, (s) => { s.cyl(0.6, 0.7, 0.35, C.white, 0, 0, 0, { seg: 8 }).cyl(0.52, 0.52, 0.04, C.woodD, 0, 0.33, 0, { seg: 8 }); const n = 6; for (let i = 0; i < n; i++) s.cyl(0.13 - i * 0.008, 0.17 - i * 0.008, h / n + 0.02, i % 2 ? 0xb98a5a : 0xa57848, Math.sin(i * 0.35) * 0.12, 0.35 + (i * h) / n, 0, { seg: 8 }); }),
  palmTop: () => memo('palmTop', (s) => {
    for (let i = 0; i < 7; i++) { const a = (i * TAU) / 7, cs = Math.cos(a), sn = Math.sin(a), k = i % 2 ? 0x4fae5a : 0x3d9950; s.box(0.72, 0.05, 0.34, k, cs * 0.4, 0.1, sn * 0.4, { ry: -a, rz: 0.12, b: 0.02 }).box(0.7, 0.05, 0.26, k, cs * 0.98, -0.02, sn * 0.98, { ry: -a, rz: -0.38, b: 0.02 }).box(0.45, 0.05, 0.14, k, cs * 1.4, -0.29, sn * 1.4, { ry: -a, rz: -0.8, b: 0.02 }); }
    for (let i = 0; i < 3; i++) s.ball(0.16, 0x7a4b28, Math.cos(i * 2.1) * 0.22, -0.06, Math.sin(i * 2.1) * 0.22, { seg: 9 });
  }),
  coconut: () => memo('coco', (s) => { s.ball(0.27, 0x7a4b28, 0, 0, 0, { seg: 10 }).ball(0.05, C.black, 0.08, 0.08, 0.23, { seg: 6 }).ball(0.05, C.black, -0.08, 0.08, 0.23, { seg: 6 }).ball(0.045, C.black, 0, -0.04, 0.25, { seg: 6 }); }),
  plant: (k = 0, pot = C.white) => memo(`plant${k},${pot}`, (s) => {
    s.cyl(0.28, 0.2, 0.36, pot, 0, 0, 0, { seg: 12 }).cyl(0.24, 0.24, 0.02, C.woodD, 0, 0.35, 0, { seg: 12 });
    if (k === 0) for (let i = 0; i < 7; i++) { const a = i * 0.9; s.box(0.17, 0.6, 0.04, i % 2 ? C.green : C.greenD, Math.cos(a) * 0.13, 0.32, Math.sin(a) * 0.13, { ry: -a + 1.57, rx: 0.32, b: 0.02 }); }
    else if (k === 1) s.gem(0.34, C.green, 0, 0.66, 0).gem(0.24, 0x7bcf6a, 0.18, 0.86, 0.06).gem(0.22, C.greenD, -0.16, 0.86, -0.05);
    else { s.cyl(0.03, 0.04, 0.5, C.woodD, 0, 0.35, 0, { seg: 6 }).ball(0.36, C.greenD, 0, 1.05, 0, { seg: 10 }); }
  }),
  hedge: (w = 2, h = 1, d = 0.6) => memo(`hedge${w},${h},${d}`, (s) => {
    s.box(w, h, d, 0x4b9e4f, 0, 0, 0, { b: 0.12, sh: 0.35 }); const r = rng(w * 31 + d * 7);
    const n = Math.round(w * d * 2.2); for (let i = 0; i < n; i++) s.gem(0.13 + r() * 0.09, r() < 0.15 ? C.pink : r() < 0.5 ? 0x62b85c : 0x3f8a45, (r() - 0.5) * (w - 0.2), h - 0.02, (r() - 0.5) * (d - 0.15));
  }),
  float: (c = C.pink, c2 = C.white) => memo(`float${c},${c2}`, (s) => { for (let i = 0; i < 8; i++) s.torus(0.72, 0.24, i % 2 ? c : c2, 0, 0.1, 0, { rx: Math.PI / 2, rz: (i * TAU) / 8, al: TAU / 8 + 0.01, seg: 4 }); s.disc(0.66, c2, 0, 0.17, 0); }),
  raft: (w = 2, d = 2, c = C.yellow) => memo(`raft${w},${d},${c}`, (s) => { const n = Math.round(w / 0.4); for (let i = 0; i < n; i++) s.box(w / n - 0.02, 0.22, d, i % 2 ? c : C.white, -w / 2 + (i + 0.5) * (w / n), -0.22, 0, { b: 0.08 }); }),
  beachBall: (r = 0.6) => memo(`bball${r}`, (s) => { [C.red, C.white, C.blue, C.white, C.yellow, C.white].forEach((c, i) => { const g = new THREE.SphereGeometry(r, 4, 12, (i * TAU) / 6, TAU / 6); (s as any).geo(g, c, 0, 0, 0, {}, r * 2); }); }),
  shower: () => memo('shower', (s) => { s.box(1.2, 0.12, 1.2, C.greyL).cyl(0.05, 0.05, 2.5, C.metal, 0, 0.1, -0.5, { seg: 8 }).box(0.07, 0.07, 0.5, C.metal, 0, 2.5, -0.28).cyl(0.18, 0.2, 0.08, C.metal, 0, 2.38, 0); }),
  // ───────────── pacchi, bauli, oggetti ─────────────
  gift: (c = C.red, c2 = C.gold, k = 0.8) => memo(`gift${c},${c2},${k}`, (s) => {
    s.box(k, k * 0.78, k, c, 0, 0, 0, { b: 0.04 }).box(k * 1.06, k * 0.18, k * 1.06, c, 0, k * 0.7, 0, { b: 0.03 }).box(k * 0.18, k * 0.9, k * 1.08, c2, 0, 0, 0, { b: 0.01 }).box(k * 1.08, k * 0.9, k * 0.18, c2, 0, 0, 0, { b: 0.01 });
    for (const x of [-1, 1]) s.torus(k * 0.16, k * 0.055, c2, x * k * 0.16, k * 1.0, 0, { rz: x * 0.5, seg: 10 });
  }),
  chestBase: (c = C.red) => memo(`chestB${c}`, (s) => { s.box(1.2, 0.55, 0.8, c, 0, 0, 0, { b: 0.05 }); for (const x of [-0.42, 0.42]) s.box(0.13, 0.57, 0.84, C.gold, x, 0, 0, { b: 0.02 }); s.box(0.22, 0.24, 0.06, C.gold, 0, 0.32, 0.41); }),
  chestLid: (c = C.red) => memo(`chestL${c}`, (s) => { s.box(1.24, 0.24, 0.84, c, 0, 0, 0.42, { b: 0.09 }); for (const x of [-0.42, 0.42]) s.box(0.13, 0.26, 0.88, C.gold, x, 0, 0.42, { b: 0.08 }); }),
  carton: (w = 1, h = 1, d = 1, tint = 0) => memo(`cart${w},${h},${d},${tint}`, (s) => {
    const c = [C.card, 0xd9ab74, 0xbf8e58, 0xc79560][tint % 4];
    s.box(w, h, d, c, 0, 0, 0, { b: 0.03, sh: 0.22 }).box(w * 0.16, h + 0.012, d * 1.004, C.tape, 0, 0, 0, { b: 0.01, sh: 0.1 });
    if (w > 0.7) s.box(w * 0.22, h * 0.18, 0.02, C.white, w * 0.26, h * 0.6, d / 2 + 0.002, { b: 0.004 }).box(w * 0.1, h * 0.12, 0.02, C.greyD, -w * 0.3, h * 0.14, d / 2 + 0.002, { b: 0.004 });
  }),
  boxPile: (seed = 1, w = 2, d = 1.5, h = 2.4) => memo(`pile${seed},${w},${d},${h}`, (s) => {
    const r = rng(seed); let y = 0; const cs = [C.card, 0xd9ab74, 0xbf8e58, 0xc79560];
    while (y < h) {
      const lh = 0.55 + r() * 0.35, n = Math.max(1, Math.round(w / 1.05)), m = Math.max(1, Math.round(d / 1.05)), shr = 1 - (y / h) * 0.12;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const bw = w / n, bd = d / m, c = cs[(r() * 4) | 0], px = (-w / 2 + (i + 0.5) * bw) * shr, pz = (-d / 2 + (j + 0.5) * bd) * shr, a = (r() - 0.5) * 0.1;
        s.box(bw - 0.03, lh, bd - 0.03, c, px, y, pz, { ry: a, b: 0.03, sh: 0.25 }); if (r() < 0.8) s.box(0.14, lh + 0.01, bd - 0.02, C.tape, px, y, pz, { ry: a, b: 0.01 });
      }
      y += lh;
    }
  }),
  cardBall: (r = 1.2) => memo(`cball${r}`, (s) => {
    const q = rng(7), cs = [C.card, 0xd9ab74, 0xbf8e58, 0xe0b887]; s.ball(r * 0.86, C.cardD, 0, 0, 0, { seg: 14, sh: 0 });
    const n = 46; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, k = Math.sqrt(1 - y * y); s.push(Math.cos(a) * k * r * 0.8, y * r * 0.8, Math.sin(a) * k * r * 0.8, q() * 3, q() * 3, q() * 3).box(r * (0.34 + q() * 0.22), r * (0.3 + q() * 0.2), r * 0.34, cs[(q() * 4) | 0], 0, -r * 0.18, 0, { sh: 0, b: 0.03 }).pop(); }
    for (let i = 0; i < 3; i++) s.torus(r * 0.99, r * 0.07, C.tape, 0, 0, 0, { rx: i * 1.1, ry: i * 0.9, seg: 24, s: [1, 1, 1.6] });
  }),
  signPost: (c = C.cream) => memo(`sign${c}`, (s) => { s.box(0.1, 0.9, 0.1, C.woodD, 0, 0, -0.02).box(1.05, 0.66, 0.09, C.wood, 0, 0.7, 0, { b: 0.05 }).box(0.92, 0.54, 0.03, c, 0, 0.76, 0.045, { b: 0.01 }); for (let i = 0; i < 3; i++) s.box(0.66 - i * 0.14, 0.045, 0.012, C.greyD, -i * 0.05, 1.16 - i * 0.12, 0.066, { b: 0.004 }); }),
  priceTag: (c = C.yellow) => memo(`ptag${c}`, (s) => { s.cyl(0.02, 0.02, 0.55, C.metal, 0, 0, 0, { seg: 6 }).cyl(0.14, 0.16, 0.04, C.black, 0, 0, 0, { seg: 10 }).box(0.42, 0.3, 0.03, c, 0, 0.5, 0, { b: 0.01 }).box(0.24, 0.09, 0.02, C.red, 0, 0.62, 0.015, { b: 0.004 }).box(0.28, 0.04, 0.02, C.black, 0, 0.55, 0.015, { b: 0.004 }); }),
  brugola: (c = C.metal) => memo(`brug${c}`, (s) => { s.cyl(0.075, 0.075, 1.1, c, 0, 0, 0, { seg: 6 }).cyl(0.075, 0.075, 0.42, c, 0.2, 0.85, 0, { seg: 6, rz: Math.PI / 2 }).cyl(0.1, 0.1, 0.36, C.red, 0, -0.04, 0, { seg: 8 }); }),
  door: (c = C.sky, w = 2.4) => memo(`door${c},${w}`, (s) => {
    s.box(w / 2 - 0.02, 2.3, 0.16, c, -w / 4, 0, 0).box(w / 2 - 0.02, 2.3, 0.16, c, w / 4, 0, 0); for (const x of [-1, 1]) for (const y of [0.25, 1.3]) s.box(w / 2 - 0.4, 0.78, 0.05, C.white, (x * w) / 4, y, 0.075, { b: 0.02 });
    s.box(0.62, 0.62, 0.12, C.gold, 0, 0.88, 0.12, { b: 0.06 }).cyl(0.1, 0.1, 0.06, C.black, 0, 1.19, 0.18, { rx: Math.PI / 2, seg: 10 }).box(0.08, 0.2, 0.05, C.black, 0, 1.0, 0.19, { b: 0.01 });
  }),
  doorFrame: (w = 2.4, c = C.white) => memo(`dframe${w},${c}`, (s) => { for (const x of [-1, 1]) s.box(0.3, 2.7, 0.4, c, x * (w / 2 + 0.15), 0, 0); s.box(w + 0.6, 0.34, 0.44, c, 0, 2.45, 0); }),
  pouf: (r = 0.7, c = C.orange) => memo(`pouf${r},${c}`, (s) => { s.ball(r, c, 0, 0, 0, { seg: 18, s: [1, 0.86, 1], sh: 0.3 }); for (let i = 0; i < 6; i++) s.torus(r * 0.985, 0.025, C.cream, 0, 0, 0, { ry: (i * Math.PI) / 6, seg: 20, s: [1, 0.87, 1] }); s.cyl(0.1, 0.1, 0.05, C.cream, 0, r * 0.84, 0, { seg: 10 }); }),
  spring: (c = C.red) => memo(`spring${c}`, (s) => { s.cyl(0.42, 0.5, 0.12, C.greyD, 0, 0, 0); for (let i = 0; i < 4; i++) s.torus(0.26, 0.05, C.metal, 0, 0.17 + i * 0.12, 0, { rx: Math.PI / 2 + 0.12, seg: 14 }); s.dome(0.68, c, 0, 0.6, 0, { s: [1, 0.55, 1], seg: 18 }); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; s.ball(0.1, C.white, Math.cos(a) * 0.42, 0.86, Math.sin(a) * 0.42, { s: [1, 0.5, 1], seg: 8 }); } s.ball(0.13, C.white, 0, 0.95, 0, { s: [1, 0.5, 1], seg: 8 }); }),
  // ───────────── magazzino ─────────────
  rack: (w = 3, h = 3.2, seed = 1) => memo(`rack${w},${h},${seed}`, (s) => {
    const r = rng(seed); for (const x of [-1, 1]) for (const z of [-0.45, 0.45]) s.box(0.12, h, 0.12, C.navy, x * (w / 2 - 0.06), 0, z);
    const n = Math.round(h / 1.05); for (let i = 0; i < n; i++) {
      const y = 0.1 + i * 1.02; for (const z of [-0.45, 0.45]) s.box(w, 0.12, 0.08, C.orange, 0, y, z); s.box(w - 0.1, 0.05, 0.96, C.woodL, 0, y + 0.1, 0);
      let x = -w / 2 + 0.2; while (x < w / 2 - 0.5) { const bw = 0.45 + r() * 0.45, bh = 0.35 + r() * 0.4; if (r() < 0.86) { s.box(bw, bh, 0.75, [C.card, 0xd9ab74, 0xbf8e58][(r() * 3) | 0], x + bw / 2, y + 0.15, 0, { b: 0.02, sh: 0.2 }).box(0.1, bh + 0.01, 0.76, C.tape, x + bw / 2, y + 0.15, 0, { b: 0.005 }); } x += bw + 0.08; }
    }
  }),
  fence: (w = 2) => memo(`fence${w}`, (s) => { const n = Math.max(1, Math.round(w / 1.6)); for (let i = 0; i <= n; i++) s.box(0.1, 0.95, 0.1, C.yellow, -w / 2 + (i * w) / n, 0, 0); for (const y of [0.1, 0.8]) s.box(w, 0.06, 0.06, C.greyD, 0, y, 0); const k = Math.round(w / 0.26); for (let i = 0; i < k; i++) s.box(0.03, 0.72, 0.03, C.metal, -w / 2 + ((i + 0.5) * w) / k, 0.12, 0, { b: 0.005 }); }),
  neon: (c = 0xb8ffd0) => memo(`neon${c}`, (s) => { s.box(1.6, 0.1, 0.24, C.greyD, 0, 0.06, 0).cyl(0.05, 0.05, 1.45, c, 0, -0.7, 0.0, { rz: Math.PI / 2, g: 1, seg: 8 }); }),
  washer: () => memo('washer', (s) => { s.box(1.3, 0.7, 1.7, C.yellow, 0, 0.22, 0, { b: 0.12 }).box(1.0, 0.5, 0.7, C.black, 0, 0.86, -0.35).box(0.9, 0.36, 0.1, 0x9fe8ff, 0, 0.95, 0.02, { g: 0.6 }).cyl(0.62, 0.68, 0.14, C.blue, 0, 0.03, 0.72, { seg: 16 }).box(0.16, 0.16, 0.05, C.white, -0.42, 0.55, 0.86, { g: 1 }).box(0.16, 0.16, 0.05, C.white, 0.42, 0.55, 0.86, { g: 1 }).cyl(0.1, 0.12, 0.16, C.orange, 0, 1.36, -0.35, { g: 1, seg: 10 }); for (const x of [-0.6, 0.6]) s.cyl(0.22, 0.22, 0.16, C.black, x, 0.14, -0.5, { rz: Math.PI / 2, seg: 12 }); }),
  trolley: (c = C.blue) => memo(`troll${c}`, (s) => { s.box(1.0, 0.1, 1.5, C.metal, 0, 0.3, 0); for (const x of [-0.42, 0.42]) for (const z of [-0.6, 0.6]) s.cyl(0.12, 0.12, 0.08, C.black, x, 0.08, z, { rz: Math.PI / 2, seg: 10 }); s.box(1.02, 0.05, 0.05, c, 0, 1.15, -0.76).box(0.05, 0.85, 0.05, C.metal, -0.48, 0.34, -0.74).box(0.05, 0.85, 0.05, C.metal, 0.48, 0.34, -0.74).box(0.8, 0.5, 0.7, C.card, 0, 0.4, 0.3).box(0.7, 0.4, 0.5, 0xd9ab74, 0.05, 0.4, -0.4).box(0.5, 0.3, 0.5, C.red, 0, 0.9, 0.25); }),
  // ───────────── cucina ─────────────
  counter: (w = 2, c = C.orange, top = C.woodL) => memo(`count${w},${c},${top}`, (s) => { s.box(w, 0.86, 0.9, c, 0, 0.06, 0).box(w - 0.1, 0.08, 0.8, C.black, 0, 0, 0.02).box(w + 0.08, 0.1, 1.0, top, 0, 0.92, 0); const n = Math.max(1, Math.round(w / 0.7)); for (let i = 0; i < n; i++) s.box(w / n - 0.08, 0.7, 0.05, C.cream, -w / 2 + ((i + 0.5) * w) / n, 0.14, 0.45, { b: 0.02 }).box(0.24, 0.04, 0.05, C.metal, -w / 2 + ((i + 0.5) * w) / n, 0.72, 0.49, { b: 0.01 }); }),
  fridge: (c = C.red) => memo(`fridge${c}`, (s) => { s.box(1.1, 2.3, 0.95, c, 0, 0.05, 0, { b: 0.14 }).box(1.0, 0.04, 0.03, C.black, 0, 1.5, 0.47).box(0.07, 0.5, 0.09, C.metal, -0.4, 1.65, 0.5).box(0.07, 0.7, 0.09, C.metal, -0.4, 0.7, 0.5).box(0.16, 0.12, 0.02, C.yellow, 0.2, 1.8, 0.48).box(0.12, 0.16, 0.02, C.white, 0.25, 1.1, 0.48); }),
  oven: () => memo('oven', (s) => { s.box(1.1, 0.96, 0.92, C.white, 0, 0.04, 0).box(0.86, 0.5, 0.04, C.black, 0, 0.16, 0.46).box(0.7, 0.34, 0.03, 0xff7a2f, 0, 0.24, 0.475, { g: 0.9 }).box(0.8, 0.05, 0.08, C.metal, 0, 0.7, 0.5); for (let i = 0; i < 4; i++) s.cyl(0.05, 0.05, 0.05, C.red, -0.36 + i * 0.24, 0.86, 0.47, { rx: Math.PI / 2, seg: 8 }); for (const x of [-0.26, 0.26]) for (const z of [-0.22, 0.2]) s.cyl(0.17, 0.17, 0.03, C.black, x, 1.0, z); s.cyl(0.24, 0.2, 0.24, C.metal, -0.26, 1.03, 0.2).cyl(0.03, 0.03, 0.3, C.black, 0.02, 1.16, 0.2, { rz: Math.PI / 2, seg: 6 }); }),
  cabinet: (c = C.orange) => memo(`cab${c}`, (s) => { s.box(1.5, 1.0, 0.7, c, 0, 0, 0).box(1.36, 0.86, 0.05, C.woodD, 0, 0.07, 0.33); for (let i = 0; i < 4; i++) s.cyl(0.1, 0.08, 0.2, [C.teal, C.white, C.yellow, C.red][i], -0.48 + i * 0.32, 0.12, 0.36, { seg: 10 }); }),
  cabinetFist: (len = 1.8) => memo(`fist${len}`, (s) => { const n = Math.round(len / 0.2); for (let i = 0; i < n; i++) s.torus(0.13, 0.035, C.metal, 0, 0.45, -len / 2 + i * 0.2, { rx: 0.15, seg: 10 }); s.box(0.8, 0.72, 0.5, C.red, 0, 0.1, len / 2, { b: 0.2 }).box(0.84, 0.72, 0.16, C.white, 0, 0.1, len / 2 - 0.3, { b: 0.05 }).ball(0.17, C.red, 0.42, 0.5, len / 2 - 0.02, { seg: 10 }); }),
  dinTable: (w = 6, d = 1.8, c = C.woodL) => memo(`dint${w},${d},${c}`, (s) => { s.box(w, 0.16, d, c, 0, 0.9, 0, { b: 0.06 }).box(w - 0.8, 0.02, 0.6, C.red, 0, 1.05, 0); legs4(s, w / 2 - 0.25, d / 2 - 0.25, 0.92, C.woodD, 0.1); const n = Math.floor(w / 1.4); for (let i = 0; i < n; i++) for (const z of [-0.55, 0.55]) s.cyl(0.28, 0.2, 0.05, C.white, -w / 2 + (i + 0.5) * (w / n), 1.06, z, { seg: 16 }).cyl(0.14, 0.14, 0.02, [C.red, C.orange, C.green][i % 3], -w / 2 + (i + 0.5) * (w / n), 1.1, z, { seg: 12 }); }),
  tray: (w = 2, d = 2, c = C.metal) => memo(`tray${w},${d},${c}`, (s) => { s.box(w, 0.14, d, c, 0, -0.14, 0, { b: 0.05 }).box(w - 0.2, 0.02, d - 0.2, C.cream, 0, -0.005, 0); for (const x of [-1, 1]) s.box(0.1, 0.1, d, c, x * (w / 2 - 0.05), -0.02, 0).torus(0.2, 0.05, c, x * (w / 2 + 0.1), -0.05, 0, { rx: Math.PI / 2, seg: 10 }); }),
  rollPin: (len = 3, r = 0.45) => memo(`rpin${len},${r}`, (s) => { s.cyl(r, r, len, C.woodL, 0, -len / 2, 0, { seg: 16, sh: 0 }); for (const y of [-1, 1]) s.cyl(r * 0.34, r * 0.34, 0.6, C.red, 0, y > 0 ? len / 2 : -len / 2 - 0.6, 0, { seg: 10, sh: 0 }).cyl(r * 1.02, r * 1.02, 0.12, C.wood, 0, y * len * 0.3, 0, { seg: 16, sh: 0 }); }),
  pan: () => memo('pan', (s) => { s.cyl(0.62, 0.5, 0.18, C.black, 0, 0, 0, { seg: 18 }).cyl(0.52, 0.52, 0.02, C.greyD, 0, 0.18, 0, { seg: 18 }).box(0.16, 0.07, 1.0, C.red, 0, 0.1, 1.0).ball(0.3, C.white, 0, 0.18, 0, { s: [1, 0.15, 1] }).ball(0.13, C.yellow, 0, 0.22, 0, { s: [1, 0.6, 1], seg: 8 }); }),
  // ───────────── ufficio / antiquariato ─────────────
  desk: (c = C.walnut) => memo(`desk${c}`, (s) => { s.box(2.0, 0.12, 0.95, c, 0, 0.82, 0).box(0.6, 0.8, 0.85, c, -0.62, 0.02, 0).box(0.1, 0.82, 0.85, c, 0.9, 0, 0); for (let i = 0; i < 3; i++) s.box(0.5, 0.22, 0.04, C.woodD, -0.62, 0.08 + i * 0.25, 0.43).ball(0.04, C.gold, -0.62, 0.19 + i * 0.25, 0.47, { seg: 6 }); }),
  filing: (c = 0x6f8792) => memo(`filing${c}`, (s) => { s.box(0.95, 1.6, 0.85, c, 0, 0.02, 0); for (let i = 0; i < 4; i++) s.box(0.82, 0.34, 0.05, 0x87a0ab, 0, 0.08 + i * 0.38, 0.42, { b: 0.02 }).box(0.24, 0.05, 0.06, C.metal, 0, 0.27 + i * 0.38, 0.46, { b: 0.01 }).box(0.2, 0.08, 0.02, C.cream, 0, 0.34 + i * 0.38 - 0.18, 0.45, { b: 0.004 }); }),
  wardrobe: (w = 1.8, h = 3, c = C.walnut) => memo(`ward${w},${h},${c}`, (s) => {
    s.box(w, h, 0.9, c, 0, 0.12, 0, { b: 0.06 }).box(w + 0.24, 0.2, 1.1, C.woodD, 0, h + 0.06, 0, { b: 0.07 }).box(w + 0.14, 0.18, 1.0, C.woodD, 0, 0, 0); s.extrude([[-w * 0.36, 0], [w * 0.36, 0], [0, 0.42]], 0.2, C.woodD, 0, h + 0.24, -0.1);
    for (const x of [-1, 1]) s.box(w / 2 - 0.1, h - 0.4, 0.06, 0x7d5230, (x * w) / 4, 0.32, 0.45).box(w / 2 - 0.34, h * 0.32, 0.03, c, (x * w) / 4, 0.5, 0.48).box(w / 2 - 0.34, h * 0.36, 0.03, c, (x * w) / 4, 0.62 + h * 0.36, 0.48).ball(0.055, C.gold, x * 0.09, 1.5, 0.5, { seg: 8 });
  }),
  coatRack: (c = 0x4a3a4a) => memo(`coat${c}`, (s) => { for (let i = 0; i < 3; i++) s.box(0.5, 0.07, 0.1, c, Math.cos(i * 2.09) * 0.22, 0.02, Math.sin(i * 2.09) * 0.22, { ry: -i * 2.09 }); s.cyl(0.05, 0.07, 1.8, c, 0, 0.04, 0, { seg: 8 }).ball(0.2, 0xe8dcc4, 0, 1.95, 0, { seg: 12, s: [0.9, 1.1, 0.9] }).ball(0.05, C.black, -0.07, 2.0, 0.17, { seg: 6 }).ball(0.05, C.black, 0.07, 2.0, 0.17, { seg: 6 }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; s.cyl(0.025, 0.03, 0.3, c, Math.cos(a) * 0.12, 1.5, Math.sin(a) * 0.12, { rz: -Math.cos(a) * 0.8, rx: Math.sin(a) * 0.8, seg: 6 }); } s.box(0.56, 0.7, 0.2, 0x3c4a58, 0, 0.85, 0, { b: 0.08 }); }),
  /** Braccio di manichino lungo 1 lungo +z: si scala in z per allungarlo. */
  mannArm: () => memo('marm', (s) => { s.cyl(0.075, 0.1, 1, 0xe8dcc4, 0, -0.5, 0.5, { rx: Math.PI / 2, seg: 8 }); }),
  mannHand: () => memo('mhand', (s) => { s.box(0.3, 0.12, 0.3, 0xe8dcc4, 0, -0.06, 0.1, { b: 0.04 }); for (let i = 0; i < 4; i++) s.cyl(0.032, 0.04, 0.3, 0xe8dcc4, -0.12 + i * 0.08, -0.15, 0.36, { rx: Math.PI / 2 - 0.35, seg: 6 }); s.cyl(0.035, 0.045, 0.24, 0xe8dcc4, 0.2, -0.12, 0.14, { rx: Math.PI / 2, rz: -0.7, seg: 6 }).ball(0.1, C.woodD, 0, 0, -0.06, { seg: 8 }); }),
  skullLamp: () => memo('skull', (s) => { s.cyl(0.26, 0.34, 0.16, 0x4a4a55, 0, 0, 0, { seg: 8 }).cyl(0.06, 0.08, 0.9, 0x4a4a55, 0, 0.1, 0, { seg: 8 }).ball(0.32, 0xf0ead6, 0, 1.24, 0, { seg: 14 }).box(0.3, 0.2, 0.26, 0xf0ead6, 0, 0.9, 0.08, { b: 0.05 }).ball(0.1, 0x7dff9a, -0.12, 1.24, 0.26, { g: 1, seg: 8 }).ball(0.1, 0x7dff9a, 0.12, 1.24, 0.26, { g: 1, seg: 8 }); for (let i = 0; i < 3; i++) s.box(0.05, 0.08, 0.03, C.black, -0.08 + i * 0.08, 0.92, 0.22, { b: 0.005 }); s.dome(0.4, 0x6a3b5c, 0, 1.34, 0, { s: [1, 0.7, 1] }); }),
  tomb: (k = 0) => memo(`tomb${k}`, (s) => { const c = [0x8a94a0, 0x79838f, 0x98a2ad][k % 3]; s.box(0.95, 0.14, 0.5, 0x6c7580, 0, 0, 0).box(0.8, 0.8, 0.2, c, 0, 0.1, 0, { b: 0.05 }).cyl(0.396, 0.396, 0.188, c, 0, 0.806, 0, { rx: Math.PI / 2, seg: 16 }).box(0.42, 0.2, 0.02, C.yellow, 0, 0.62, 0.11, { b: 0.004 }).box(0.5, 0.04, 0.02, 0x5c6570, 0, 0.42, 0.105, { b: 0.004 }).box(0.38, 0.04, 0.02, 0x5c6570, 0, 0.32, 0.105, { b: 0.004 }); }),
  deadTree: () => memo('dtree', (s) => { const c = 0x5a4a52; s.cyl(0.12, 0.24, 1.6, c, 0, 0, 0, { seg: 7 }).cyl(0.05, 0.1, 1.1, c, 0.32, 1.3, 0, { rz: -0.7, seg: 6 }).cyl(0.04, 0.09, 1.0, c, -0.34, 1.4, 0.1, { rz: 0.8, seg: 6 }).cyl(0.03, 0.08, 0.9, c, 0.02, 1.5, -0.1, { rx: -0.3, seg: 6 }).cyl(0.02, 0.05, 0.5, c, 0.78, 1.95, 0, { rz: 0.4, seg: 5 }); }),
  gclock: () => memo('gclock', (s) => { s.box(0.9, 2.4, 0.6, C.walnut, 0, 0, 0).box(1.05, 0.7, 0.7, C.woodD, 0, 2.3, 0).cyl(0.28, 0.28, 0.05, C.cream, 0, 2.62, 0.36, { rx: Math.PI / 2, seg: 18 }).box(0.03, 0.2, 0.02, C.black, 0, 2.66, 0.4).box(0.14, 0.03, 0.02, C.black, 0.05, 2.64, 0.4).box(0.5, 1.4, 0.04, C.black, 0, 0.6, 0.29).cyl(0.02, 0.02, 0.9, C.gold, 0, 0.95, 0.33, { seg: 5 }).cyl(0.14, 0.14, 0.04, C.gold, 0, 0.8, 0.34, { rx: Math.PI / 2, seg: 12 }); }),
  cart: (c = 0x9c5a3c) => memo(`rcart${c}`, (s) => { s.box(1.3, 0.75, 1.5, c, 0, 0.3, 0, { b: 0.08 }).box(1.1, 0.06, 1.3, C.black, 0, 1.02, 0).box(1.4, 0.12, 1.6, C.greyD, 0, 0.9, 0); for (const x of [-0.55, 0.55]) for (const z of [-0.48, 0.48]) s.cyl(0.2, 0.2, 0.1, C.black, x, 0.14, z, { rz: Math.PI / 2, seg: 12 }); s.box(0.4, 0.5, 0.06, C.cream, -0.2, 1.0, 0.2, { rx: 0.3 }).box(0.4, 0.5, 0.06, C.white, 0.2, 1.0, -0.1, { rx: -0.2, ry: 0.4 }).ball(0.12, C.gold, 0, 0.7, 0.78, { g: 0.7, seg: 8 }); }),
  rails: (len = 6) => memo(`rails${len}`, (s) => { const n = Math.round(len / 0.7); for (let i = 0; i < n; i++) s.box(1.5, 0.05, 0.24, C.walnut, 0, 0, -len / 2 + (i + 0.5) * (len / n)); for (const x of [-0.5, 0.5]) s.box(0.08, 0.1, len, C.metal, x, 0.02, 0); }),
  candelabra: () => memo('cndl', (s) => { s.cyl(0.18, 0.24, 0.08, C.gold, 0, 0, 0).cyl(0.03, 0.04, 1.2, C.gold, 0, 0.06, 0, { seg: 6 }); for (const x of [-0.26, 0, 0.26]) s.cyl(0.05, 0.05, 0.2, C.white, x, x ? 1.12 : 1.26, 0, { seg: 8 }).ball(0.06, 0xffb347, x, x ? 1.4 : 1.54, 0, { g: 1, s: [0.8, 1.5, 0.8], seg: 8 }); s.box(0.56, 0.05, 0.05, C.gold, 0, 1.06, 0); }),
  // ───────────── canyon ─────────────
  cactus: (h = 1.8) => memo(`cact${h}`, (s) => { const c = 0x4a9a5e; s.cyl(0.3, 0.4, 0.1, C.woodD, 0, 0, 0, { seg: 10 }).cyl(0.2, 0.22, h - 0.2, c, 0, 0.06, 0, { seg: 10 }).dome(0.2, c, 0, h - 0.15, 0, { seg: 10 }); s.cyl(0.11, 0.11, 0.36, c, 0.28, h * 0.42, 0, { rz: 1.57, seg: 8 }).cyl(0.11, 0.11, 0.5, c, 0.46, h * 0.45 + 0.1, 0, { seg: 8 }).dome(0.11, c, 0.46, h * 0.45 + 0.59, 0, { seg: 8 }).cyl(0.1, 0.1, 0.34, c, -0.27, h * 0.56, 0, { rz: 1.57, seg: 8 }).cyl(0.1, 0.1, 0.36, c, -0.43, h * 0.56 + 0.14, 0, { seg: 8 }).dome(0.1, c, -0.43, h * 0.56 + 0.49, 0, { seg: 8 }); for (let i = 0; i < 9; i++) { const a = i * 2.2; s.cone(0.025, 0.1, C.white, Math.cos(a) * 0.21, 0.35 + i * (h - 0.6) / 9, Math.sin(a) * 0.21, { rz: -Math.cos(a) * 1.57, rx: Math.sin(a) * 1.57, seg: 4 }); } s.ball(0.09, C.pink, 0, h + 0.07, 0, { seg: 8 }); }),
  cardWall: (w = 3, h = 3, d = 1.4, seed = 1) => memo(`cwall${w},${h},${d},${seed}`, (s) => {
    const r = rng(seed), cs = [0xd9a566, 0xcf9759, 0xe0b27a, 0xc58c50]; const rows = Math.max(1, Math.round(h / 0.95)), n = Math.max(1, Math.round(w / 1.3));
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const bw = w / n, bh = h / rows, jx = (r() - 0.5) * 0.08, jz = (r() - 0.5) * 0.16, c = cs[(r() * 4) | 0]; s.box(bw + 0.02, bh, d + jz, c, -w / 2 + (i + 0.5) * bw + jx, j * bh, 0, { b: 0.035, sh: 0.24 }); if (r() < 0.65) s.box(0.16, bh + 0.005, d + jz + 0.02, C.tape, -w / 2 + (i + 0.5) * bw + jx, j * bh, 0, { b: 0.005 }); if (r() < 0.2) s.box(0.3, 0.2, 0.02, C.white, -w / 2 + (i + 0.3) * bw, j * bh + bh * 0.5, (d + jz) / 2 + 0.012, { b: 0.004 }); }
  }),
  tumble: () => memo('tumble', (s) => { for (let i = 0; i < 7; i++) s.torus(0.42 - (i % 3) * 0.06, 0.03, i % 2 ? 0xb58a55 : 0xc9a06a, 0, 0, 0, { rx: i * 0.9, ry: i * 1.3, seg: 12 }); }),
  // ───────────── natale ─────────────
  xmasTree: (h = 2.6, c = 0x2f8f5b) => memo(`xtree${h},${c}`, (s) => {
    s.cyl(0.14, 0.17, h * 0.2, C.woodD, 0, 0, 0, { seg: 8 }); const n = 4; for (let i = 0; i < n; i++) s.cyl(0.04 + (n - 1 - i) * 0.05, h * (0.32 - i * 0.055), h * 0.28, i % 2 ? c : 0x37a067, 0, h * (0.15 + i * 0.185), 0, { seg: 9, ry: i }); const r = rng(h * 10);
    const cs = [C.red, C.yellow, C.sky, C.pink, C.white]; for (let i = 0; i < 16; i++) { const t = r(), a = i * 2.4, R = h * (0.3 - t * 0.24); s.ball(0.075, cs[i % 5], Math.cos(a) * R, h * (0.22 + t * 0.66), Math.sin(a) * R, { seg: 6, g: i % 3 === 0 ? 0.9 : 0 }); }
    s.extrude(starPts(0.22, 0.1), 0.07, C.gold, 0, h * 0.98, -0.035, { g: 1 });
  }),
  candy: (h = 1.8, c = C.red) => memo(`candy${h},${c}`, (s) => { const n = Math.round(h / 0.2); for (let i = 0; i < n; i++) s.cyl(0.11, 0.11, h / n + 0.005, i % 2 ? c : C.white, 0, (i * h) / n, 0, { seg: 10, sh: 0 }); for (let i = 0; i < 6; i++) s.torus(0.26, 0.11, i % 2 ? c : C.white, 0.26, h, 0, { rz: (i * Math.PI) / 6, al: Math.PI / 6 + 0.02, seg: 3 }); }),
  candyBar: (len = 5) => memo(`cbar${len}`, (s) => { const n = Math.round(len / 0.34); for (let i = 0; i < n; i++) s.cyl(0.16, 0.16, len / n + 0.005, i % 2 ? C.red : C.white, 0, 0, -len / 2 + (i * len) / n, { rx: Math.PI / 2, seg: 10, sh: 0 }); s.cyl(0.32, 0.4, 0.5, C.green, 0, -0.5, 0).ball(0.3, C.gold, 0, 0.12, 0, { seg: 12 }); }),
  snowman: () => memo('snowman', (s) => { s.ball(0.5, C.white, 0, 0.45, 0).ball(0.36, C.white, 0, 1.1, 0).ball(0.26, C.white, 0, 1.6, 0).cone(0.06, 0.3, C.orange, 0, 1.45, 0.38, { rx: Math.PI / 2, seg: 8 }); for (const x of [-0.09, 0.09]) s.ball(0.04, C.black, x, 1.68, 0.23, { seg: 6 }); s.torus(0.26, 0.07, C.red, 0, 1.4, 0, { rx: Math.PI / 2 }).cyl(0.2, 0.2, 0.3, C.black, 0, 1.82, 0).cyl(0.32, 0.32, 0.04, C.black, 0, 1.8, 0); }),
  lightString: (len = 6) => memo(`lstr${len}`, (s) => { const n = Math.round(len / 0.5), cs = [C.red, C.yellow, C.green, C.sky, C.pink]; for (let i = 0; i <= n; i++) { const t = i / n, x = -len / 2 + t * len, y = -Math.abs(Math.sin(t * Math.PI * Math.max(1, Math.round(len / 3)))) * 0.24; s.ball(0.085, cs[i % 5], x, y, 0, { g: 1, seg: 7 }); if (i < n) s.box(len / n, 0.02, 0.02, C.greenD, x + len / n / 2, y + 0.06, 0, { b: 0.002 }); } }),
  snowflake: (r = 0.5) => memo(`flake${r}`, (s) => { for (let i = 0; i < 3; i++) s.box(r * 2, 0.07, 0.04, C.white, 0, -0.035, 0, { rz: (i * Math.PI) / 3, g: 0.5, b: 0.01 }); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; s.box(r * 0.5, 0.06, 0.04, C.white, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66 - 0.03, 0, { rz: a + 1.57, g: 0.5, b: 0.01 }); } }),
  ladder: (h = 6) => memo(`ladder${h}`, (s) => { for (const x of [-0.7, 0.7]) s.box(0.12, 0.12, h, C.metal, x, 0, 0); const n = Math.round(h / 0.5); for (let i = 0; i < n; i++) s.box(1.4, 0.08, 0.12, i % 6 ? C.white : C.yellow, 0, 0.02, -h / 2 + (i + 0.5) * (h / n)); }),
  // ───────────── gag ─────────────
  truck: () => memo('truck', (s) => {
    const g = 0x3fae5a; s.box(3.2, 3.0, 5.6, g, 0, 0.8, -1.2, { b: 0.12 }).box(3.0, 2.3, 1.9, 0x2f8f48, 0, 0.7, 2.6, { b: 0.2 }).box(2.6, 0.9, 0.08, 0xbfeaff, 0, 1.85, 3.52, { g: 0.4 }).box(3.1, 0.5, 0.3, C.greyD, 0, 0.45, 3.55);
    for (const x of [-1.05, 1.05]) s.cyl(0.26, 0.26, 0.1, C.glow, x, 1.0, 3.56, { rx: Math.PI / 2, g: 1, seg: 14 }); for (let i = 0; i < 5; i++) s.box(0.2, 0.42, 0.06, C.white, -0.5 + i * 0.25, 0.74, 3.58);
    for (const x of [-1.45, 1.45]) for (const z of [-2.8, -1.3, 2.4]) s.cyl(0.62, 0.62, 0.4, C.black, x, 0.42, z, { rz: Math.PI / 2, seg: 16 }).cyl(0.3, 0.3, 0.44, C.greyL, x, 0.4, z, { rz: Math.PI / 2, seg: 10 });
    for (const x of [-1.62, 1.62]) s.box(0.05, 1.1, 3.6, C.yellow, x, 1.9, -1.2).box(0.06, 0.24, 2.6, C.red, x, 2.45, -1.2).box(0.06, 0.18, 2.0, g, x, 2.1, -1.2); s.box(1.9, 0.2, 0.05, C.yellow, 0, 2.6, 3.42);
    for (const x of [-0.42, 0.42]) s.ball(0.2, C.white, x, 2.35, 3.52, { s: [1, 1, 0.4] }).ball(0.1, C.black, x * 0.9, 2.33, 3.6, { seg: 8, s: [1, 1, 0.5] });
  }),
  crosswalk: () => memo('cross', (s) => { for (let i = 0; i < 6; i++) s.quad(-2.5 + i * 0.95, -1.4, -2.0 + i * 0.95, 1.4, 0, C.white); }),
  speaker: () => memo('speaker', (s) => { s.box(0.44, 0.6, 0.34, C.black).cyl(0.14, 0.14, 0.03, C.greyL, 0, 0.12, 0.17, { rx: Math.PI / 2, seg: 14 }).cyl(0.08, 0.08, 0.03, C.greyL, 0, 0.38, 0.17, { rx: Math.PI / 2, seg: 12 }); }),
  column: (h = 3, c = C.white) => memo(`col${h},${c}`, (s) => { s.box(0.9, 0.2, 0.9, c).cyl(0.32, 0.36, h, c, 0, 0.18, 0, { seg: 14 }).box(0.8, 0.16, 0.8, c, 0, h, 0); }),
  rope: (w = 2) => memo(`rope${w}`, (s) => { for (const x of [-1, 1]) s.cyl(0.16, 0.2, 0.06, C.gold, (x * w) / 2, 0, 0, { seg: 12 }).cyl(0.035, 0.035, 0.85, C.gold, (x * w) / 2, 0.04, 0, { seg: 8 }).ball(0.07, C.gold, (x * w) / 2, 0.92, 0, { seg: 8 }); const n = 8; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; s.box(w / n + 0.03, 0.07, 0.07, C.red, -w / 2 + t * w, 0.76 - Math.sin(t * Math.PI) * 0.22, 0, { rz: -Math.cos(t * Math.PI) * 0.32, b: 0.02 }); } }),
  escalator: (w = 2.4, n = 8, rise = 0.25, run = 0.5) => memo(`esc${w},${n},${rise},${run}`, (s) => { for (const x of [-1, 1]) { const L = Math.hypot(n * rise, n * run); s.box(0.18, 0.7, L, 0x9fd7e8, x * (w / 2 + 0.12), (n * rise) / 2 + 0.2, (n * run) / 2, { rx: Math.atan2(rise, run), b: 0.05 }).box(0.24, 0.12, L, C.black, x * (w / 2 + 0.12), (n * rise) / 2 + 0.92, (n * run) / 2, { rx: Math.atan2(rise, run), b: 0.05 }); } }),
  // ───────────── arredi della versione 2 ─────────────
  /** lampada da terra completa: identica a quella che spara */
  lampFull: (c = C.red): G => memo(`lampfull${c}`, (s) => { s.merge(F.lampBase(C.black), new THREE.Matrix4()).merge(F.lampHead(c), new THREE.Matrix4().makeTranslation(0, 1.55, 0)); }),
  kiosk: () => memo('kiosk', (s) => { s.cyl(0.42, 0.5, 0.1, C.greyD, 0, 0, 0, { seg: 20, t: 'metal' }).box(0.3, 0.95, 0.2, C.white, 0, 0.08, -0.04, { b: 0.05, t: 'plastic' }).box(0.86, 0.62, 0.1, C.white, 0, 1.0, 0.02, { rx: -0.6, b: 0.05, t: 'plastic' }).box(0.72, 0.48, 0.03, 0x9fe6ff, 0, 1.07, 0.075, { rx: -0.6, g: 0.9, b: 0.01, t: 'plastic' }); [C.red, C.orange, C.yellow, 0x9ad14b, C.green].forEach((c, i) => s.ball(0.06, c, -0.26 + i * 0.13, 1.28, 0.16, { seg: 10, g: 0.4 })); s.box(0.7, 0.2, 0.04, C.yellow, 0, 0.62, 0.09, { b: 0.02, t: 'paper' }); }),
  smile: () => memo('smile', (s) => { s.cyl(0.34, 0.34, 0.09, C.yellow, 0, 0, -0.045, { rx: Math.PI / 2, seg: 28, g: 0.35, t: 'plastic' }); for (const e of [-1, 1]) s.ball(0.05, C.black, e * 0.12, 0.09, 0.05, { seg: 8, s: [1, 1.5, 0.5] }); for (let i = -4; i <= 4; i++) s.ball(0.028, C.black, i * 0.047, -0.15 + i * i * 0.0065, 0.05, { seg: 6 }); s.cyl(0.02, 0.02, 0.55, C.metal, 0, -0.85, -0.02, { seg: 6 }); }),
  ticket: () => memo('ticket', (s) => { s.cyl(0.3, 0.36, 0.09, C.greyD, 0, 0, 0, { seg: 16, t: 'metal' }).cyl(0.06, 0.06, 0.95, C.greyL, 0, 0.08, 0, { seg: 10 }).box(0.52, 0.5, 0.34, C.red, 0, 0.98, 0, { b: 0.08, t: 'plastic' }).box(0.4, 0.17, 0.02, 0x16161c, 0, 1.24, 0.175, { b: 0.01 }).cyl(0.09, 0.09, 0.08, C.black, 0, 1.06, 0.15, { rx: Math.PI / 2, seg: 12 }).box(0.1, 0.16, 0.012, C.white, 0, 0.93, 0.19, { b: 0.004, t: 'paper' }).box(0.6, 0.06, 0.4, C.white, 0, 1.47, 0, { b: 0.02 }); }),
  slip: () => memo('slip', (s) => { s.box(0.34, 0.46, 0.02, C.white, 0, 0, 0, { b: 0.005, t: 'paper' }).box(0.22, 0.05, 0.024, C.red, 0, 0.34, 0).box(0.16, 0.13, 0.024, C.black, 0, 0.14, 0); }),
  gnome: (c = C.red) => memo(`gnome${c}`, (s) => { s.mat = 'plastic'; s.box(0.2, 0.12, 0.3, C.walnut, -0.12, 0, 0.05).box(0.2, 0.12, 0.3, C.walnut, 0.12, 0, 0.05).cyl(0.2, 0.3, 0.42, C.blue, 0, 0.1, 0, { seg: 12 }).box(0.44, 0.07, 0.36, C.black, 0, 0.28, 0).ball(0.21, C.skin, 0, 0.66, 0.02, { seg: 12 }).cone(0.19, 0.42, C.white, 0, 0.62, 0.12, { rx: Math.PI, seg: 10, t: 'plush' }).ball(0.06, 0xf0a07a, 0, 0.67, 0.23, { seg: 8 }).cone(0.25, 0.62, c, 0, 0.74, 0, { seg: 12, t: 'fabric' }); for (const e of [-0.08, 0.08]) s.ball(0.03, C.black, e, 0.73, 0.2, { seg: 6 }); for (const e of [-1, 1]) s.cyl(0.06, 0.07, 0.34, C.blue, e * 0.27, 0.22, 0.04, { rz: e * 0.35, seg: 8 }); }),
  bed: (w = 1.7, c = C.blue) => memo(`bed${w},${c}`, (s) => { s.box(w, 0.32, 2.3, C.woodL, 0, 0.06, 0).box(w + 0.1, 1.05, 0.12, C.wood, 0, 0, -1.18).box(w - 0.08, 0.2, 2.16, C.white, 0, 0.36, 0, { b: 0.07 }).box(w, 0.1, 1.5, c, 0, 0.5, 0.38, { b: 0.045 }).box(w - 0.06, 0.06, 0.34, C.white, 0, 0.57, -0.3, { b: 0.03 }); for (const e of w > 1.3 ? [-w / 4, w / 4] : [0]) s.box(0.62, 0.15, 0.38, C.white, e, 0.55, -0.86, { b: 0.07, rx: -0.15 }); }),
  bunk: (c = C.red, c2 = C.yellow) => memo(`bunk${c},${c2}`, (s) => { s.mat = 'wood'; for (const x of [-0.6, 0.6]) for (const z of [-1.1, 1.1]) s.box(0.1, 2.3, 0.1, c, x, 0, z); for (const y of [0.3, 1.5]) s.box(1.2, 0.12, 2.2, c, 0, y, 0).box(1.1, 0.16, 2.1, C.white, 0, y + 0.12, 0, { t: 'fabric' }).box(1.12, 0.08, 1.4, y > 1 ? c2 : C.sky, 0, y + 0.26, 0.3, { t: 'fabric' }); s.box(0.06, 0.24, 2.2, c, 0.6, 1.85, 0); for (let i = 0; i < 5; i++) s.box(0.06, 0.05, 0.42, c2, 0.66, 0.35 + i * 0.32, 0.8); }),
  crib: (c = C.white) => memo(`crib${c}`, (s) => { s.mat = 'wood'; for (const x of [-0.45, 0.45]) { for (let i = 0; i < 7; i++) s.cyl(0.025, 0.025, 0.55, c, x, 0.35, -0.6 + i * 0.2, { seg: 6 }); s.box(0.07, 0.07, 1.36, c, x, 0.88, 0).box(0.07, 0.07, 1.36, c, x, 0.3, 0); } s.box(0.95, 0.9, 0.07, c, 0, 0.1, -0.66).box(0.95, 0.9, 0.07, c, 0, 0.1, 0.66).box(0.84, 0.14, 1.25, C.sky, 0, 0.36, 0, { t: 'fabric' }); }),
  bear: (k = 1, c = 0xb07a4a) => memo(`plushbear${k},${c}`, (s) => { s.push(0, 0, 0, 0, 0, 0, k).ball(0.42, c, 0, 0.42, 0, { s: [1, 1.05, 0.85] }).ball(0.3, c, 0, 1.0, 0.04).ball(0.13, 0xe8c9a0, 0, 0.94, 0.28, { seg: 10 }).ball(0.05, C.black, 0, 0.99, 0.4, { seg: 6 }); for (const e of [-1, 1]) s.ball(0.12, c, e * 0.23, 1.25, 0, { seg: 8 }).ball(0.035, C.black, e * 0.11, 1.07, 0.3, { seg: 6 }).ball(0.17, c, e * 0.42, 0.55, 0.12, { seg: 8, s: [0.8, 1.3, 0.8] }).ball(0.19, c, e * 0.27, 0.14, 0.32, { seg: 8, s: [0.9, 0.9, 1.3] }).disc(0.1, 0xe8c9a0, e * 0.27, 0.14, 0.58, { rx: 0 }); s.pop(); }),
  blocks: (seed = 1) => memo(`blocks${seed}`, (s) => { s.mat = 'plastic'; const r = rng(seed + 90), K = [C.red, C.blue, C.yellow, C.green, C.pink, C.orange]; for (let i = 0; i < 6; i++) s.box(0.42, 0.42, 0.42, K[(r() * 6) | 0], (i % 3) * 0.46 - 0.46 + (i > 2 ? 0.2 : 0) + r() * 0.05, i > 4 ? 0.84 : i > 2 ? 0.42 : 0, r() * 0.2 - 0.1, { ry: r() * 0.5, b: 0.04 }); }),
  tent: (c = C.red, c2 = C.white) => memo(`tent${c}`, (s) => { s.mat = 'fabric'; for (let i = 0; i < 8; i++) s.cyl(0.04, 0.95, 1.9, i % 2 ? c : c2, 0, 0, 0, { seg: 1, a0: (i * Math.PI) / 4, al: Math.PI / 4, open: true }); s.ball(0.09, C.gold, 0, 1.95, 0, { seg: 8 }); }),
  horse: (c = C.pink) => memo(`horse${c}`, (s) => { s.mat = 'wood'; for (const e of [-0.2, 0.2]) s.torus(0.75, 0.05, C.woodD, e, 0.78, 0, { ry: Math.PI / 2, rz: -2.4, al: 1.7, seg: 14 }); s.box(0.36, 0.36, 0.85, c, 0, 0.62, 0, { b: 0.12 }).box(0.24, 0.62, 0.26, c, 0, 0.85, 0.42, { rx: 0.35, b: 0.08 }).box(0.22, 0.24, 0.5, c, 0, 1.32, 0.66, { b: 0.08 }).box(0.08, 0.55, 0.12, C.white, 0, 0.95, 0.28, { rx: 0.35, t: 'plush' }); for (const x of [-0.13, 0.13]) for (const z of [-0.32, 0.32]) s.box(0.1, 0.6, 0.12, c, x, 0.08, z); }),
  mirror: (c = C.gold, w = 1.1) => memo(`mirror${c},${w}`, (s) => { s.box(w, 2.1, 0.1, c, 0, 0.12, 0, { b: 0.04, t: 'wood' }).box(w - 0.2, 1.88, 0.03, 0xbfe4f2, 0, 0.23, 0.05, { b: 0.005, g: 0.35, t: 'plastic' }); for (const [x, y, l] of [[-0.12, 1.4, 0.5], [0.08, 0.9, 0.8]]) s.box(0.05, l, 0.006, C.white, x, y, 0.07, { rz: -0.6, g: 0.7, b: 0.002 }); for (const e of [-1, 1]) s.box(0.12, 0.1, 0.6, c, e * w * 0.38, 0, 0); }),
  toilet: () => memo('toilet', (s) => { s.mat = 'marble'; s.cyl(0.2, 0.26, 0.38, C.white, 0, 0, 0.05).cyl(0.31, 0.22, 0.12, C.white, 0, 0.36, 0.1, { s: [1, 1, 1.25] }).torus(0.24, 0.055, 0xf2f6f8, 0, 0.5, 0.12, { rx: Math.PI / 2, s: [1, 1.25, 1] }).box(0.6, 0.55, 0.24, C.white, 0, 0.42, -0.32, { b: 0.05 }).cyl(0.05, 0.05, 0.05, C.metal, 0, 0.97, -0.32, { seg: 8 }); }),
  tub: (c = C.white) => memo(`tub${c}`, (s) => { s.mat = 'marble'; s.box(0.95, 0.16, 2.0, c, 0, 0.1, 0, { b: 0.07 }).box(0.12, 0.5, 2.0, c, -0.44, 0.15, 0, { b: 0.05 }).box(0.12, 0.5, 2.0, c, 0.44, 0.15, 0, { b: 0.05 }).box(0.95, 0.5, 0.12, c, 0, 0.15, -0.95, { b: 0.05 }).box(0.95, 0.5, 0.12, c, 0, 0.15, 0.95, { b: 0.05 }).box(0.78, 0.05, 1.8, 0x8fd8f0, 0, 0.46, 0, { g: 0.2 }).cyl(0.03, 0.03, 0.35, C.metal, 0, 0.65, -0.92, { seg: 8 }).box(0.05, 0.05, 0.25, C.metal, 0, 0.98, -0.82).ball(0.13, C.yellow, 0.1, 0.56, 0.3, { seg: 8 }).ball(0.08, C.yellow, 0.1, 0.7, 0.38, { seg: 8 }); }),
  sink: (c = C.teal) => memo(`sinkcab${c}`, (s) => { s.box(1.1, 0.75, 0.55, c, 0, 0.05, 0, { t: 'wood' }).box(1.2, 0.12, 0.62, C.white, 0, 0.8, 0.01, { t: 'marble', b: 0.04 }).cyl(0.03, 0.03, 0.2, C.metal, 0, 0.9, -0.2, { seg: 8 }).box(0.04, 0.04, 0.2, C.metal, 0, 1.08, -0.12); for (const e of [-0.12, 0.12]) s.ball(0.035, C.gold, e, 0.5, 0.29, { seg: 6 }); }),
  curtain: (w = 2, c = C.purple) => memo(`curtain${w},${c}`, (s) => { s.cyl(0.04, 0.04, w + 0.3, C.gold, 0, 2.35, 0, { rz: Math.PI / 2, seg: 8, sh: 0 }); const n = Math.round(w / 0.16); for (let i = 0; i < n; i++) s.cyl(0.1, 0.1, 2.3, i % 2 ? c : (c & 0xfefefe) >> 1, -w / 2 + (i + 0.5) * (w / n), 0.03, i % 2 ? 0.03 : -0.03, { seg: 7 }); }),
  dummy: (c = C.teal, k = 0) => memo(`manneq${c},${k}`, (s) => { s.mat = 'plastic'; const w = 0xefe6da; s.cyl(0.3, 0.34, 0.06, C.greyD, 0, 0, 0, { seg: 14, t: 'metal' }).cyl(0.03, 0.03, 0.6, C.metal, 0, 0, 0, { seg: 6 }); for (const e of [-0.1, 0.1]) s.cyl(0.085, 0.07, 0.72, C.navy, e, 0.1, 0, { seg: 8, t: 'fabric' }); s.cyl(0.24, 0.17, 0.58, c, 0, 0.8, 0, { seg: 10, t: 'fabric', s: [1, 1, 0.7] }).cyl(0.06, 0.06, 0.12, w, 0, 1.36, 0, { seg: 8 }).ball(0.17, w, 0, 1.6, 0, { s: [0.9, 1.15, 0.95] }); const a = k ? 2.4 : 0.25; s.cyl(0.055, 0.05, 0.55, c, -0.3, k ? 1.25 : 0.78, 0, { rz: -a, seg: 8, t: 'fabric' }).cyl(0.055, 0.05, 0.55, c, 0.3, k > 1 ? 1.25 : 0.78, 0, { rz: k > 1 ? a : 0.25, seg: 8, t: 'fabric' }); }),
  bbq: () => memo('bbq', (s) => { for (const a of [0, 2.1, 4.2]) s.cyl(0.03, 0.03, 0.75, C.greyD, Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25, { seg: 6, rz: -Math.sin(a) * 0.25, rx: Math.cos(a) * 0.25 }); s.dome(0.42, C.black, 0, 0.72, 0, { rx: Math.PI }).cyl(0.42, 0.42, 0.04, C.metal, 0, 0.72, 0).dome(0.42, C.red, 0, 0.78, -0.18, { rx: -0.7, t: 'metal' }); for (let i = 0; i < 4; i++) s.cyl(0.05, 0.05, 0.28, 0xb5533c, -0.2 + i * 0.13, 0.79, 0.1, { rx: Math.PI / 2, seg: 6 }); }),
  topiary: (k = 0) => memo(`planttop${k}`, (s) => { s.box(0.56, 0.46, 0.56, k % 2 ? C.white : 0xb5653c, 0, 0, 0, { t: 'stone' }).cyl(0.05, 0.05, 0.5, C.woodD, 0, 0.4, 0, { seg: 6 }); if (k % 3 === 0) s.ball(0.42, 0x4c9a55, 0, 1.15, 0).ball(0.26, 0x57a860, 0, 1.68, 0); else if (k % 3 === 1) s.cone(0.46, 1.6, 0x458f50, 0, 0.7, 0, { seg: 12 }); else for (let i = 0; i < 3; i++) s.ball(0.36 - i * 0.08, 0x4f9e58, 0, 0.95 + i * 0.48, 0, { s: [1, 0.7, 1] }); }),
  fountain: () => memo('tombfount', (s) => { s.mat = 'marble'; s.cyl(1.3, 1.4, 0.42, 0xd8d2c4, 0, 0, 0, { seg: 18 }).cyl(1.12, 1.12, 0.03, 0x6fcbea, 0, 0.42, 0, { seg: 18, g: 0.25 }).cyl(0.16, 0.24, 0.9, 0xd8d2c4, 0, 0.42, 0).cyl(0.62, 0.3, 0.16, 0xd8d2c4, 0, 1.25, 0).cyl(0.52, 0.52, 0.02, 0x6fcbea, 0, 1.41, 0, { g: 0.25 }).ball(0.16, 0xd8d2c4, 0, 1.55, 0); }),
  crate: (c = C.woodL) => memo(`benchcrate${c}`, (s) => { s.box(0.9, 0.08, 0.9, c, 0, 0, 0); for (const y of [0.12, 0.42, 0.72]) for (const e of [-0.43, 0.43]) s.box(0.9, 0.2, 0.05, c, 0, y, e).box(0.05, 0.2, 0.9, c, e, y, 0); for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) s.box(0.09, 0.95, 0.09, C.wood, x, 0, z); }),
  paints: (seed = 1) => memo(`paints${seed}`, (s) => { s.mat = 'metal'; const r = rng(seed + 40), K = [C.red, C.blue, C.yellow, C.green, C.pink, C.orange, C.purple]; for (let i = 0; i < 6; i++) { const x = (i % 3) * 0.42 - 0.42 + (i > 2 ? 0.2 : 0), y = i > 4 ? 0.8 : i > 2 ? 0.4 : 0, k = K[(r() * 7) | 0]; s.cyl(0.19, 0.19, 0.36, C.greyL, x, y, 0, { seg: 12 }).cyl(0.195, 0.195, 0.14, k, x, y + 0.1, 0, { seg: 12, t: 'paper' }).cyl(0.17, 0.17, 0.02, k, x, y + 0.36, 0, { seg: 12 }); } }),
  sawbench: () => memo('sawbench', (s) => { s.box(1.8, 0.1, 1.0, C.woodL, 0, 0.75, 0); for (const x of [-0.8, 0.8]) for (const z of [-0.4, 0.4]) s.box(0.1, 0.75, 0.1, C.orange, x, 0, z, { t: 'metal' }); s.cyl(0.34, 0.34, 0.03, C.metal, 0, 0.72, 0, { rx: Math.PI / 2, seg: 20 }).box(1.1, 0.09, 0.24, C.wood, 0.3, 0.85, 0.28).box(0.3, 0.3, 0.3, C.red, -0.6, 0.2, 0, { t: 'metal' }); for (let i = 0; i < 12; i++) s.box(0.05, 0.08, 0.03, C.greyL, Math.cos((i * Math.PI) / 6) * 0.34, 0.86 + Math.sin((i * Math.PI) / 6) * 0.34, 0, { rz: (i * Math.PI) / 6 }); }),
  toolwall: (seed = 1) => memo(`toolwall${seed}`, (s) => { const r = rng(seed + 7); s.box(2.2, 1.9, 0.12, C.orange, 0, 0.35, 0, { t: 'pegboard' }); for (let i = 0; i < 10; i++) { const x = (i % 5) * 0.4 - 0.8, y = i > 4 ? 0.65 : 1.45, k = r(); if (k < 0.35) s.box(0.06, 0.42, 0.05, C.wood, x, y, 0.1).box(0.24, 0.1, 0.09, C.metal, x, y + 0.38, 0.1); else if (k < 0.65) s.box(0.05, 0.4, 0.04, C.metal, x, y, 0.1).box(0.09, 0.2, 0.08, C.red, x, y + 0.34, 0.1, { t: 'plastic' }); else s.torus(0.13, 0.035, C.metal, x, y + 0.36, 0.1, { al: 4.6, seg: 10 }).box(0.06, 0.3, 0.05, C.metal, x, y - 0.04, 0.1); } s.box(2.2, 0.35, 0.5, C.greyD, 0, 0, 0.15); }),
  till: (c = C.yellow) => memo(`till${c}`, (s) => { s.box(0.9, 0.85, 2.4, C.greyL, 0, 0, 0).box(0.7, 0.05, 2.3, C.black, 0, 0.85, 0, { t: 'leather' }).box(0.5, 0.45, 0.5, C.greyD, 0.45, 0.85, -0.7).box(0.46, 0.34, 0.05, 0x9fe0ff, 0.45, 1.3, -0.55, { rx: -0.3, g: 0.6 }).box(0.06, 1.3, 0.06, C.greyL, -0.3, 0.85, -1.0).box(0.44, 0.44, 0.16, c, -0.3, 2.1, -1.0, { g: 0.4, t: 'plastic' }); }),
  gateAlarm: () => memo('gatealarm', (s) => { s.mat = 'plastic'; for (const e of [-0.85, 0.85]) s.box(0.12, 1.7, 0.7, C.white, e, 0, 0, { b: 0.06 }).box(0.13, 1.1, 0.4, C.greyL, e, 0.35, 0).box(0.14, 0.1, 0.5, C.red, e, 1.55, 0, { g: 0.6 }); }),
  fork: () => memo('forklift', (s) => { s.mat = 'metal'; s.box(1.2, 0.7, 1.5, C.yellow, 0, 0.3, -0.25, { b: 0.08 }).box(1.1, 0.3, 0.5, C.greyD, 0, 0.95, -0.8).box(0.6, 0.12, 0.6, C.black, 0, 0.98, -0.1, { t: 'leather' }).box(0.6, 0.6, 0.12, C.black, 0, 1.05, -0.42, { t: 'leather' }); for (const x of [-0.52, 0.52]) { s.box(0.07, 1.3, 0.07, C.black, x, 1, 0.42).box(0.07, 1.3, 0.07, C.black, x, 1, -0.9); for (const z of [-0.8, 0.45]) s.cyl(0.28, 0.28, 0.2, C.black, x * 1.1, 0.18, z, { rz: Math.PI / 2, seg: 12, t: 'asphalt' }); } s.box(1.2, 0.08, 1.45, C.yellow, 0, 2.28, -0.24); for (const x of [-0.3, 0.3]) s.box(0.12, 2.2, 0.12, C.greyD, x, 0.1, 0.72).box(0.14, 0.06, 1.1, C.greyL, x, 0.12, 1.3); s.box(0.9, 0.4, 0.08, C.greyD, 0, 0.2, 0.8); for (const e of [-0.28, 0.28]) s.ball(0.12, C.white, e, 0.85, 0.53, { seg: 10, g: 0.6 }).ball(0.055, C.black, e, 0.85, 0.64, { seg: 8 }); }),
  vase: (c = C.teal) => memo(`vase${c}`, (s) => { s.mat = 'marble'; s.cyl(0.14, 0.2, 0.12, c, 0, 0, 0).ball(0.27, c, 0, 0.36, 0, { s: [1, 1.1, 1] }).cyl(0.17, 0.1, 0.24, c, 0, 0.58, 0).torus(0.25, 0.03, C.gold, 0, 0.36, 0, { rx: Math.PI / 2 }); }),
  piano: () => memo('deskpiano', (s) => { s.box(1.6, 1.15, 0.5, C.black, 0, 0, -0.1, { t: 'plastic' }).box(1.5, 0.1, 0.35, C.black, 0, 0.62, 0.28, { t: 'plastic' }).box(1.36, 0.04, 0.24, C.white, 0, 0.72, 0.3); for (let i = 0; i < 9; i++) s.box(0.05, 0.04, 0.14, C.black, -0.6 + i * 0.15, 0.75, 0.24); s.cyl(0.24, 0.26, 0.42, C.red, 0, 0, 0.85, { t: 'leather' }); }),
  cooler: () => memo('cooler', (s) => { s.box(0.42, 0.95, 0.42, C.white, 0, 0, 0, { t: 'plastic' }).cyl(0.17, 0.2, 0.48, 0x9fdcf5, 0, 0.97, 0, { g: 0.2 }).box(0.2, 0.05, 0.12, C.grey, 0, 0.6, 0.24).box(0.06, 0.07, 0.05, C.red, -0.07, 0.75, 0.22).box(0.06, 0.07, 0.05, C.blue, 0.07, 0.75, 0.22); }),
  printer: () => memo('printer', (s) => { s.mat = 'plastic'; s.box(0.9, 0.95, 0.75, C.greyL, 0, 0, 0).box(0.92, 0.2, 0.78, C.greyD, 0, 0.72, 0).box(0.5, 0.03, 0.4, C.white, 0, 0.62, 0.5, { t: 'paper', rx: 0.2 }).box(0.24, 0.02, 0.14, 0x8dffb0, 0.26, 0.937, 0.22, { g: 0.7 }); }),
  stack: (seed = 1) => memo(`picstack${seed}`, (s) => { const r = rng(seed + 11); for (let i = 0; i < 7; i++) s.box(0.5 + r() * 0.16, 0.09, 0.36 + r() * 0.1, BOOKS[(r() * 10) | 0], r() * 0.1 - 0.05, i * 0.09, r() * 0.08, { ry: r() * 0.6 - 0.3, b: 0.015 }); }),
  cushions: (seed = 1) => memo(`cushion${seed}`, (s) => { s.mat = 'fabric'; const r = rng(seed + 21), K = [C.red, C.teal, C.yellow, C.pink, C.purple, C.orange]; for (let i = 0; i < 5; i++) s.box(0.75, 0.22, 0.75, K[(r() * 6) | 0], r() * 0.2 - 0.1, i * 0.19, r() * 0.2 - 0.1, { ry: r() * 1.5, b: 0.1 }); }),
  plates: () => memo('plates', (s) => { s.mat = 'marble'; for (let i = 0; i < 9; i++) s.cyl(0.26, 0.16, 0.04, i % 3 ? C.white : C.sky, Math.sin(i * 1.7) * 0.03, i * 0.05, 0, { seg: 16 }); }),
  meatballs: () => memo('meatballs', (s) => { s.cyl(0.55, 0.38, 0.1, C.white, 0, 0, 0, { seg: 20, t: 'marble' }); for (let i = 0; i < 9; i++) s.ball(0.14, 0x9a5a36, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), 0.17 + (i < 3 ? 0.16 : 0), Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), { seg: 8, t: 'bark' }); s.box(0.12, 0.22, 0.01, C.blue, 0.1, 0.5, 0).box(0.012, 0.35, 0.012, C.woodL, 0.04, 0.35, 0); }),
  phone: () => memo('cabincubicle', (s) => { s.box(1.8, 1.4, 0.08, 0x8e95ab, 0, 0, -0.8, { t: 'fabric' }).box(0.08, 1.4, 1.6, 0x8e95ab, -0.9, 0, 0, { t: 'fabric' }).box(1.6, 0.07, 0.7, C.woodL, 0, 0.74, -0.4).box(0.7, 0.45, 0.05, C.black, 0, 0.95, -0.55).box(0.6, 0.36, 0.01, 0x9fe0ff, 0, 1.0, -0.52, { g: 0.7 }).box(0.45, 0.03, 0.18, C.greyL, 0, 0.82, -0.25); }),
  parasolbase: () => memo('hosereel', (s) => { s.mat = 'plastic'; for (let i = 0; i < 5; i++) s.torus(0.42 - i * 0.04, 0.05, 0x3f9a5a, 0, 0.05 + i * 0.07, 0, { rx: Math.PI / 2, seg: 16 }); }),
  shrubrow: (w = 2) => memo(`plantrow${w}`, (s) => { s.box(w, 0.42, 0.6, 0xa5683e, 0, 0, 0, { t: 'wood' }); const n = Math.round(w / 0.4); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); s.gem(0.3, i % 2 ? 0x55a85a : 0x6dbb5e, x, 0.6, 0, { ry: i }); s.ball(0.09, [C.pink, C.yellow, C.red, C.white][i % 4], x + 0.05, 0.9, 0.12, { seg: 6, t: 'plush' }); } }),
  train: () => memo('toytrain', (s) => { s.mat = 'plastic'; s.box(0.7, 0.3, 1.5, C.red, 0, 0.2, 0, { b: 0.06 }).cyl(0.27, 0.27, 0.8, C.blue, 0, 0.32, 0.3, { rx: Math.PI / 2, seg: 12 }).box(0.62, 0.62, 0.5, C.yellow, 0, 0.5, -0.45, { b: 0.05 }).box(0.76, 0.08, 0.64, C.green, 0, 1.12, -0.45).cyl(0.12, 0.08, 0.3, C.black, 0, 0.92, 0.5, { seg: 10 }); for (const e of [-0.36, 0.36]) for (const z of [-0.5, 0, 0.5]) s.cyl(0.17, 0.17, 0.08, C.black, e, 0.13, z, { rz: Math.PI / 2, seg: 10 }); }),
  cloud: (k = 0) => memo(`cloud${k}`, (s) => { const r = rng(k + 3); for (let i = 0; i < 6; i++) s.ball(0.7 + r() * 0.6, C.white, (i - 2.5) * 0.85, r() * 0.4, (r() - 0.5) * 0.8, { seg: 10, g: 0.35 }); }),
  star: (r = 0.4, c = C.gold) => memo(`star${r},${c}`, (s) => { s.extrude(starPts(r, r * 0.45), r * 0.3, c, 0, 0, -r * 0.15, { g: 0.9 }); }),
  receipt: () => memo('receipt', (s) => { s.box(0.46, 0.8, 0.03, 0xffffff, 0, -0.4, 0, { g: 0.7, b: 0.01 }); for (let i = 0; i < 5; i++) s.box(0.3, 0.035, 0.034, C.red, 0, -0.25 + i * 0.13, 0.002, { g: 0.6, b: 0.004 }); }),
};

export function starPts(R: number, r: number, n = 5): [number, number][] {
  const p: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n + Math.PI / 2, k = i % 2 ? r : R; p.push([Math.cos(a) * k, Math.sin(a) * k]); }
  return p;
}
