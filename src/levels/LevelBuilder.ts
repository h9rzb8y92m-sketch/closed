// Livello = dati strutturati -> geometria statica fusa a blocchi + solidi di collisione + trappole + trigger.
import { T } from '../core/i18n';
import * as THREE from 'three';
import { Shape, MAT, MAT_CUT, mesh, type Opt } from '../graphics/Shape';
import { F, C, clearMeshCache } from '../graphics/MeshFactory';
import { G } from '../core/ctx';
import { insane } from '../core/Insane';
import { Dir, DV, Rect, dirAng, inRect, rng } from '../core/util';
import type { TexName } from '../graphics/Tex';
import { backdrop, BackKind } from './Backdrop';
import type { CamPreset } from '../core/CameraController';
import type { Trap } from '../entities/Traps';
import type { Item, Flag } from '../entities/Interactables';

export interface Solid { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number; on: boolean; vx?: number; vz?: number; tag?: string; ref?: unknown }
export interface Theme {
  bg: number; sky: number; ground: number; hemi: number; sun: number; sunI: number; sunDir: [number, number, number];
  fog?: [number, number]; music: string; lamp?: number;
}
export interface Zone { r: Rect; y0: number; y1: number; kind: 'cam' | 'ice' | 'belt' | 'slope' | 'water' | 'oil' | 'music'; cam?: CamPreset; vx?: number; vz?: number; s?: string }
type P3 = { x: number; y: number; z: number };
interface Trigger { r: Rect; y0: number; y1: number; fn: () => void; once: boolean; done: boolean; reset: boolean }
export type RoutePt = [number, number, string?];

const CELL = 5, CHUNK = 17;

export class Level {
  root = new THREE.Group();
  solids: Solid[] = []; private grid = new Map<number, Solid[]>(); dyn: Solid[] = [];
  traps: Trap[] = []; items: Item[] = []; flags: Flag[] = []; zones: Zone[] = []; triggers: Trigger[] = []; tickers: ((dt: number) => void)[] = []; resets: (() => void)[] = [];
  spawn = { x: 0, y: 0, z: 0, a: 0 }; killY = -7; route: RoutePt[] = []; botWait: Record<number, () => boolean> = {}; fightOver: (() => boolean) | null = null; bossRef: unknown = null;
  /** arena rotante del boss: trascina chi ci sta sopra */ spin: { cx: number; cz: number; w: number } | null = null; iceFn: ((x: number, z: number) => boolean) | null = null; baseCam: CamPreset | null = null;
  /** suggerimenti per il bot di collaudo durante i numeri */ guides: (() => [number, number] | null)[] = []; /** da fare quando si lascia il reparto */ leave: (() => void)[] = []; /** da ridisegnare al prossimo passo */ dirty: (() => void)[] = []; /** scena in corso: gli altri numeri aspettano */ hold = false; /** all'ingresso nel reparto dal primo numeretto */ start: (() => void) | null = null;
  /** punti da lasciare sgombri quando si arreda: x, z, raggio */ avoid: [number, number, number][] = [];
  /** dove compare Gnuffo in questo reparto */ gn: { meet?: P3; die?: Rect; tomb?: P3; desk?: P3; stand?: P3; ghost?: P3[][] } = {};
  /** quota del negozio che si vede attorno alle stanze (-Infinity dove c'è il vuoto) */ ground: (x: number, z: number) => number = () => -Infinity;
  /** da avvisare quando si torna da una pausa: secondi passati */ paused: ((s: number) => void)[] = [];
  /** autopilota per il collaudo e per il trailer: dove andare, e quali tasti */ pilot: ((t: number) => { x: number; z: number; jump?: boolean; use?: boolean; act?: boolean; slow?: number; raw?: boolean } | null) | null = null;
  /** ingressi nascosti, per il collaudo */ holes: { x: number; y: number; z: number; ix: number; iz: number }[] = [];
  time = 0; private disposables: { dispose(): void }[] = [];
  constructor(public id: number, public title: string, public sub: string, public theme: Theme) {}

  own<T extends { dispose(): void }>(d: T) { this.disposables.push(d); return d; }
  private key(i: number, j: number) { return (i + 2000) * 5000 + j + 2000; }
  addSolid(s: Solid) {
    this.solids.push(s);
    for (let i = Math.floor(s.x0 / CELL); i <= Math.floor(s.x1 / CELL); i++) for (let j = Math.floor(s.z0 / CELL); j <= Math.floor(s.z1 / CELL); j++) { const k = this.key(i, j); let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(s); }
    return s;
  }
  /** Solidi vicini a un punto: griglia statica + elenco dinamico. */
  near(x: number, z: number, r: number, f: (s: Solid) => void) {
    const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = this.grid.get(this.key(i, j)); if (a) for (const s of a) if (s.on) f(s); }
    for (const s of this.dyn) if (s.on && s.x1 > x - r && s.x0 < x + r && s.z1 > z - r && s.z0 < z + r) f(s);
  }
  private lim = new Map<number, Solid[]>();
  /** Confine invisibile: ferma solo il giocatore, dalle fondamenta al soffitto. Sta dove si vede il negozio ma non c'è un pavimento vero. */
  addLimit(x0: number, z0: number, x1: number, z1: number, y0 = -99, y1 = 99) { const s: Solid = { x0, z0, x1, z1, y0, y1, on: true, tag: 'limit' }; for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = this.key(i, j); let a = this.lim.get(k); if (!a) this.lim.set(k, (a = [])); a.push(s); } this.limits.push(s); }
  limits: Solid[] = []; /** coni di luce nell'aria, spenti con i dettagli ridotti */ veil: THREE.Object3D | null = null;
  nearLimit(x: number, z: number, r: number, f: (s: Solid) => void) { const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const s of this.lim.get(this.key(i, j)) ?? []) if (s.on) f(s); }
  private gS: Solid | null = null;
  /** Quota del pavimento più alto sotto `yMax` (o -Infinity). */
  floorAt(x: number, z: number, yMax: number, m = 0.1): number {
    let best = -Infinity; this.gS = null;
    this.near(x, z, m, (s) => { if (s.y1 <= yMax && s.y1 > best && x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m) { best = s.y1; this.gS = s; } });
    return best;
  }
  get lastFloor() { return this.gS; }
  /** C'è un ostacolo alto almeno fino a `y + h` in questo punto? */
  blocked(x: number, z: number, y: number, r = 0.1, h = 0.55, ignore?: unknown): Solid | null {
    let hit: Solid | null = null;
    this.near(x, z, r, (s) => { if (!hit && s.y1 > y + h && s.y0 < y + h + 0.4 && x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r && (ignore === undefined || s.ref !== ignore)) hit = s; });
    return hit;
  }
  /** Distanza libera lungo una direzione a quota y (per mira e linee tratteggiate). */
  ray(x: number, z: number, dx: number, dz: number, max: number, y: number, ignore?: unknown) {
    for (let d = 0.5; d < max; d += 0.22) if (this.blocked(x + dx * d, z + dz * d, y, 0.04, 0, ignore)) return d;
    return max;
  }
  zoneAt(kind: Zone['kind'], x: number, z: number, y: number) { let r: Zone | null = null; for (const q of this.zones) if (q.kind === kind && y >= q.y0 && y <= q.y1 && inRect(x, z, q.r)) r = q; return r; }

  update(dt: number) {
    const own = this.id > 8, mad = !insane() ? 1 : own ? 1.2 : (1 + 0.25 * G.insane.grip) * G.insane.haste; /* gli ammezzati hanno regole e tempi loro */ this.time += dt * (mad > 1 && !own ? 1 + (mad - 1) * 0.6 : 1); const p = G.player.pos, fast = mad; if (this.dirty.length) { const q = this.dirty; this.dirty = []; for (const f of q) f(); }
    for (const t of this.traps) { const d = Math.max(Math.abs(t.x - p.x), Math.abs(t.z - p.z)); const near = d < t.range || t.always; if (near !== t.awake) { t.awake = near; t.root.visible = near && !t.hidden; } if (near) t.tick(t.ground || t.even ? dt : dt * fast); }
    for (const i of this.items) i.tick(dt);
    for (const f of this.tickers) f(dt);
    if (G.player.state === 'alive') for (const t of this.triggers) if (!t.done && p.y >= t.y0 && p.y <= t.y1 && inRect(p.x, p.z, t.r)) { t.done = true; t.fn(); if (!t.once) t.done = false; }
    let cz: Zone | null = null; for (const z of this.zones) if (z.kind === 'cam' && p.y >= z.y0 && p.y <= z.y1 && inRect(p.x, p.z, z.r)) cz = z;
    if (G.player.state !== 'dead') G.cam.set((cz as Zone | null)?.cam ?? this.baseCam);
  }
  /** Dopo ogni morte tutto torna com'era: il gioco si impara a memoria. */
  /** gruppi in cui a ogni vita solo alcuni sono cattivi */ casts: { t: Trap[]; lo: number; hi: number }[] = []; /** cambi di scena a ogni vita */ mut: (() => void)[] = []; /** frequenza delle molestie (0 = tregua) */ nag = 1; /** ritmo tratto per tratto (indice = numeretto attivo): 0 = ambientazione, i mobili guardano e basta; 1 = guerra. Dove manca vale 1 */ pace: number[] = [];
  resetTraps() { G.regia.cast(); for (const t of this.traps) t.reset(); for (const t of this.triggers) if (t.reset) t.done = false; for (const f of this.resets) f(); }
  add<T extends Trap>(t: T) { this.traps.push(t); this.root.add(t.root); t.root.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && q.material === MAT) { const g = q.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (g.boundingBox!.max.y - g.boundingBox!.min.y > 1.5) q.material = MAT_CUT; } }); t.reset(); return t; }
  addItem<T extends Item>(i: T) { this.items.push(i); this.root.add(i.root); return i; }
  on(r: Rect, fn: () => void, o: { once?: boolean; reset?: boolean; y0?: number; y1?: number } = {}) { const t = { r, fn, once: o.once ?? true, reset: o.reset ?? true, done: false, y0: o.y0 ?? -99, y1: o.y1 ?? 99 }; this.triggers.push(t); return t; }
  dispose() {
    this.root.removeFromParent(); for (const d of this.disposables) d.dispose(); for (const t of this.traps) t.dispose(); clearMeshCache();
    this.solids = []; this.grid.clear(); this.traps = []; this.items = []; this.dyn = [];
  }
}

export type FloorStyle = 'check' | 'wood' | 'stone' | 'turf' | 'plain' | 'sand' | 'ice' | 'asphalt' | 'tile' | 'slab' | 'concrete' | 'snow' | 'carpet' | 'herring' | 'diamond' | 'plate';
type WallKind = 'H' | 'L' | 'R' | 'X' | '-' | 'M';
type Gap = [number, number];
export interface RoomOpt { y?: number; st?: FloorStyle; c?: number[]; N?: WallKind; S?: WallKind; E?: WallKind; W?: WallKind; gN?: Gap[]; gS?: Gap[]; gE?: Gap[]; gW?: Gap[]; wall?: number; cap?: number; hN?: number; th?: number; side?: number; /** etichetta del pavimento: quelle sconosciute al terreno restano fuori dal negozio */ tag?: string }

const FLOOR_TEX: Record<FloorStyle, TexName> = { check: 'marble', wood: 'wood', stone: 'stone', turf: 'grass', plain: 'paint', sand: 'sand', ice: 'marble', asphalt: 'asphalt', tile: 'marble', slab: 'stone', concrete: 'concrete', snow: 'snow', carpet: 'carpet', herring: 'wood', diamond: 'marble', plate: 'metal' };
const waterMats: THREE.ShaderMaterial[] = [];
export const tickWater = (t: number) => { for (const m of waterMats) m.uniforms.t.value = t; };

/** quanto salgono le pareti oltre l'altezza scritta nei reparti: devono uscire dall'inquadratura */
const TALL = 2.3;
export class Builder {
  ox = 0; oz = 0; oy = 0; seed = 1; /** ampiezza della pianta: moltiplica x e z di stanze, distanze e percorsi, non la taglia di mobili e giocatore */ k = 1; /** carta da parati o rivestimento dei muri del reparto */ wallTex: TexName = 'paint';
  private chunks = new Map<string, { cast: Shape; flat: Shape; tall: Shape }>();
  constructor(public L: Level) {}
  /** Sposta l'origine: ogni sezione è disegnata in coordinate locali. */
  at(x: number, z: number, y = 0) { this.ox = x * this.k; this.oz = z * this.k; this.oy = y; return this; }
  protected chunk(x: number, z: number) { const k = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`; let c = this.chunks.get(k); if (!c) this.chunks.set(k, (c = { cast: new Shape(), flat: new Shape(), tall: new Shape() })); return c; }
  solid(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, tag?: string) { const k = this.k; return this.solidW(x0 * k, z0 * k, x1 * k, z1 * k, y0, y1, tag); }
  /** Come solid, ma in misure vere: per gli ingombri dei mobili. */
  private solidW(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, tag?: string) { return this.L.addSolid({ x0: x0 + this.ox, z0: z0 + this.oz, x1: x1 + this.ox, z1: z1 + this.oz, y0: y0 + this.oy, y1: y1 + this.oy, on: true, tag }); }

  // ───────────── pavimenti ─────────────
  floor(x0: number, z0: number, x1: number, z1: number, o: { y?: number; st?: FloorStyle; c?: number[]; th?: number; side?: number; ghost?: boolean; tag?: string } = {}) {
    const k = this.k; x0 *= k; z0 *= k; x1 *= k; z1 *= k; const y = (o.y ?? 0) + this.oy, st = o.st ?? 'plain', c = o.c ?? [C.cream, C.white], th = o.th ?? 0.7;
    const X0 = x0 + this.ox, X1 = x1 + this.ox, Z0 = z0 + this.oz, Z1 = z1 + this.oz, r = rng(Math.abs(Math.round(X0 * 13 + Z0 * 7 + y * 5)) + 3);
    if (!o.ghost) this.L.addSolid({ x0: X0, z0: Z0, x1: X1, z1: Z1, y0: y - th, y1: y, on: true, tag: o.tag ?? st });
    // due pavimenti nello stesso posto e alla stessa quota si contendono i pixel: il secondo si disegna un velo più in alto
    let up = 0; for (const q of this.laid) if (q[0] < X1 - 0.02 && q[2] > X0 + 0.02 && q[1] < Z1 - 0.02 && q[3] > Z0 + 0.02 && Math.abs(q[4] - (y + up)) < 0.005) up = q[4] + 0.007 - y; this.laid.push([X0, Z0, X1, Z1, y + up]);
    // bordo della pedana, spezzato in blocchi per il frustum culling
    const nx = Math.max(1, Math.ceil((X1 - X0) / CHUNK)), nz = Math.max(1, Math.ceil((Z1 - Z0) / CHUNK)), side = o.side ?? 0x9c7b5c;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a0 = X0 + ((X1 - X0) * i) / nx, a1 = X0 + ((X1 - X0) * (i + 1)) / nx, b0 = Z0 + ((Z1 - Z0) * j) / nz, b1 = Z0 + ((Z1 - Z0) * (j + 1)) / nz, ch = this.chunk((a0 + a1) / 2, (b0 + b1) / 2);
      ch.flat.box(a1 - a0, th, b1 - b0, side, (a0 + a1) / 2, y + up - th - 0.03, (b0 + b1) / 2, { b: 0.02, sh: 0.4 });
      this.tiles(ch.flat, a0, b0, a1, b1, y + up, st, c, r, [j === 0, j === nz - 1, i === 0, i === nx - 1]);
    }
    return this;
  }
  private tiles(s: Shape, x0: number, z0: number, x1: number, z1: number, y: number, st: FloorStyle, c: number[], r: () => number, rim: boolean[]) {
    s.mat = FLOOR_TEX[st]; const q = (a: number, b: number, d: number, e: number, col: number, k = 1, dy = 0) => s.quad(Math.max(a, x0), Math.max(b, z0), Math.min(d, x1), Math.min(e, z1), y + dy, shade(col, k));
    const under = (a: number, b: number, d: number, e: number, col: number, k: number) => q(a, b, d, e, col, k, -0.013);
    const each = (sz: number, f: (i: number, j: number, a: number, b: number) => void) => { for (let i = Math.floor(x0 / sz); i * sz < x1 - 0.001; i++) for (let j = Math.floor(z0 / sz); j * sz < z1 - 0.001; j++) if ((i + 1) * sz > x0 + 0.001 && (j + 1) * sz > z0 + 0.001) f(i, j, i * sz, j * sz); };
    switch (st) {
      case 'check': each(1, (i, j, a, b) => q(a, b, a + 1, b + 1, c[(i + j) & 1], 0.98 + r() * 0.04)); break;
      case 'tile': each(1.5, (i, j, a, b) => { under(a, b, a + 1.5, b + 1.5, c[0], 0.86); q(a + 0.04, b + 0.04, a + 1.46, b + 1.46, c[(i * 7 + j * 3) % 5 === 0 ? 1 % c.length : 0], 0.97 + r() * 0.05); }); break;
      case 'wood': each(0.5, (i, j, a, b) => { if (((i + (j % 3) * 2) % 6 + 6) % 6 !== 0 && a > x0) return; const k = 0.92 + r() * 0.13; let e = a + 0.5; while (e < x1 && (((Math.round(e / 0.5) + (j % 3) * 2) % 6 + 6) % 6) !== 0) e += 0.5; q(a, b, e - 0.015, b + 0.485, c[(r() * c.length) | 0], k); q(a, b + 0.485, e, b + 0.5, shade(c[0], 0.72)); }); break;
      case 'stone': under(x0, z0, x1, z1, c[0], 0.8); each(1.2, (_i, _j, a, b) => { const m = 0.05 + r() * 0.05; q(a + m, b + m, a + 1.2 - m, b + 1.2 - m, c[(r() * c.length) | 0], 0.94 + r() * 0.1); }); break;
      case 'slab': under(x0, z0, x1, z1, c[0], 0.7); each(2, (_i, j, a, b) => { const off = j & 1 ? 1 : 0; for (const o of [0, 1]) { const l = a + o * 2 - off; if (o) continue; q(l + 0.05, b + 0.05, l + 1.95, b + 1.95, c[(r() * c.length) | 0], 0.92 + r() * 0.12); } if (off && a + 2 >= x1 - 0.001) q(a + 1.05, b + 0.05, a + 2, b + 1.95, c[0], 0.95 + r() * 0.08); }); break;
      case 'turf': each(2, (i, j, a, b) => q(a, b, a + 2, b + 2, c[(i + j) & 1], 0.98 + r() * 0.05)); each(1.3, (_i, _j, a, b) => { if (r() < 0.55) { const X = a + r() * 1.1, Z = b + r() * 1.1; if (X > x0 + 0.1 && X < x1 - 0.2 && Z > z0 + 0.1 && Z < z1 - 0.2) s.cone(0.05, 0.13, shade(c[0], r() < 0.5 ? 1.22 : 0.84), X, y, Z, { seg: 3 }).cone(0.04, 0.1, shade(c[0], 1.14), X + 0.08, y, Z + 0.04, { seg: 3 }); } }); break;
      case 'sand': each(2.5, (_i, _j, a, b) => q(a, b, a + 2.5, b + 2.5, c[0], 0.97 + r() * 0.05)); each(1.7, (_i, _j, a, b) => { const X = a + r() * 1.3, Z = b + r() * 1.3; if (X > x0 + 0.2 && X < x1 - 0.7 && Z > z0 + 0.1 && Z < z1 - 0.1) { s.quad(X, Z, X + 0.35 + r() * 0.3, Z + 0.05, y + 0.006, shade(c[0], 0.9)); if (r() < 0.12) s.dome(0.09, pickC(r, [C.pink, C.white, C.orange]), X, y, Z + 0.2, { seg: 7 }); } }); break;
      case 'snow': each(3, (_i, _j, a, b) => q(a, b, a + 3, b + 3, c[0], 0.965 + r() * 0.045)); each(1.6, (_i, _j, a, b) => { const X = a + r() * 1.2, Z = b + r() * 1.2, k = r(); if (X > x0 + 0.4 && X < x1 - 0.8 && Z > z0 + 0.3 && Z < z1 - 0.3) { if (k < 0.5) s.disc(0.16 + r() * 0.3, shade(c[0], 0.93), X, y + 0.006, Z, { seg: 8 }); else if (k < 0.62) s.dome(0.16 + r() * 0.16, shade(c[0], 1.03), X, y - 0.02, Z, { s: [1.3, 0.5, 1], seg: 8 }); } }); break;
      case 'ice': each(2, (i, j, a, b) => { q(a, b, a + 2, b + 2, c[(i + j) & 1], 0.98 + r() * 0.03); if (r() < 0.4) { const X = a + 0.3 + r() * 0.8, Z = b + 0.3 + r() * 0.8; if (X + 0.5 < x1 && Z + 0.5 < z1 && X > x0 && Z > z0) s.box(0.7, 0.004, 0.07, C.white, X, y + 0.001, Z, { ry: 0.8, g: 0.6, b: 0.001 }).box(0.35, 0.004, 0.05, C.white, X + 0.2, y + 0.001, Z + 0.12, { ry: 0.8, g: 0.6, b: 0.001 }); } }); break;
      case 'asphalt': each(2, (_i, _j, a, b) => q(a, b, a + 2, b + 2, c[0], 0.95 + r() * 0.08)); each(1.5, (_i, _j, a, b) => { const X = a + r(), Z = b + r(); if (X > x0 && X < x1 - 0.1 && Z > z0 && Z < z1 - 0.1) s.quad(X, Z, X + 0.07, Z + 0.07, y + 0.005, shade(c[0], 1.5)); }); break;
      case 'concrete': each(3, (_i, _j, a, b) => { under(a, b, a + 3, b + 3, c[0], 0.8); q(a + 0.03, b + 0.03, a + 2.97, b + 2.97, c[(r() * c.length) | 0], 0.95 + r() * 0.08); if (r() < 0.25) { const X = a + 0.4 + r(), Z = b + 0.5 + r(); if (X > x0 && X < x1 - 1 && Z > z0 && Z < z1 - 0.8) s.disc(0.25 + r() * 0.3, shade(c[0], 0.86), X, y + 0.006, Z, { seg: 9 }); } }); break;
      case 'herring': each(1, (i, j, a, b) => { const h = (i + j) & 1; for (let k = 0; k < 4; k++) { const l = c[(r() * c.length) | 0], v = 0.9 + r() * 0.16; if (h) q(a, b + k * 0.25, a + 0.99, b + k * 0.25 + 0.24, l, v); else q(a + k * 0.25, b, a + k * 0.25 + 0.24, b + 0.99, l, v); } under(a, b, a + 1, b + 1, c[0], 0.6); }); break;
      case 'diamond': each(1.4, (i, j, a, b) => { q(a, b, a + 1.4, b + 1.4, c[0], 0.97 + r() * 0.05, -0.013); q(a + 0.03, b + 0.03, a + 1.37, b + 1.37, c[0], 0.98 + r() * 0.05); q(a - 0.2, b - 0.2, a + 0.2, b + 0.2, c[1 + ((i + j) & 1)] ?? c[1], 1, 0.003); }); break;
      case 'plate': each(2, (_i, _j, a, b) => { under(a, b, a + 2, b + 2, c[0], 0.55); q(a + 0.03, b + 0.03, a + 1.97, b + 1.97, c[(r() * c.length) | 0], 0.94 + r() * 0.1); for (const X of [0.18, 1.82]) for (const Z of [0.18, 1.82]) if (a + X > x0 && a + X < x1 && b + Z > z0 && b + Z < z1) s.disc(0.05, shade(c[0], 0.7), a + X, y + 0.004, b + Z, { seg: 6 }); }); break;
      case 'carpet': { q(x0, z0, x1, z1, c[0]); const w = 0.22; if (c[1] !== undefined && x1 - x0 > 2 && z1 - z0 > 2) [[x0, z0, x1, z0 + w], [x0, z1 - w, x1, z1], [x0, z0, x0 + w, z1], [x1 - w, z0, x1, z1]].forEach(([a, b, d, e], i) => { if (rim[i]) q(a, b, d, e, c[1], 1, 0.004); }); break; }
      default: each(4, (_i, _j, a, b) => q(a, b, a + 4, b + 4, c[0], 0.985 + r() * 0.03));
    }
    s.mat = null;
  }
  /** tappeti già stesi (ingombro e quota): chi ci si posa sopra sale di uno spessore */ rugs: [number, number, number, number, number][] = [];
  private laid: [number, number, number, number, number][] = [];
  /** Tappeto decorativo appoggiato sul pavimento. */
  rug(x0: number, z0: number, x1: number, z1: number, o: { c?: number[]; st?: 'gingham' | 'border' | 'stripe' | 'round'; y?: number } = {}) {
    const K = this.k; x0 *= K; z0 *= K; x1 *= K; z1 *= K; const c = o.c ?? [C.red, C.white], y = (o.y ?? 0) + this.oy, X = (x0 + x1) / 2 + this.ox, Z = (z0 + z1) / 2 + this.oz, w = x1 - x0, d = z1 - z0, s = this.chunk(X, Z).flat, st = o.st ?? 'border'; this.rugs.push([X - w / 2, Z - d / 2, X + w / 2, Z + d / 2, y]);
    if (st === 'round') { s.cyl(w / 2, w / 2, 0.026, c[0], X, y, Z, { seg: 30, sh: 0 }); for (let i = 0; i < 4; i++) s.ring(i < 3 ? (w / 2) * (1 - (i + 1) * 0.22) : 0, (w / 2) * (1 - i * 0.22), c[i % c.length], X, y + 0.036, Z, { seg: 30 }); return this; }
    s.box(w, 0.026, d, c[0], X, y, Z, { b: 0.01, sh: 0 });
    const q = (a: number, b: number, e: number, f: number, k: number, dy = 0.036) => s.quad(X - w / 2 + a, Z - d / 2 + b, X - w / 2 + e, Z - d / 2 + f, y + dy, k);
    if (st === 'gingham') { const n = Math.round(w / 0.5), m = Math.round(d / 0.5), mid = mix(c[0], c[1], 0.5); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) q((i * w) / n, (j * d) / m, ((i + 1) * w) / n, ((j + 1) * d) / m, (i & 1) + (j & 1) === 2 ? c[0] : (i & 1) + (j & 1) === 1 ? mid : c[1]); for (let i = 0; i < n * 2; i++) for (const e of [-0.07, d]) q((i * w) / n / 2 + 0.05, e, (i * w) / n / 2 + 0.17, e + 0.07, c[1], 0.02); }
    else if (st === 'stripe') { const n = Math.round(w / 0.45); for (let i = 0; i < n; i++) q((i * w) / n, 0, ((i + 1) * w) / n, d, c[i % c.length]); }
    else { s.frame(w, d, w - 0.36, d - 0.36, y + 0.036, c[0], X, Z).frame(w - 0.36, d - 0.36, w - 0.64, d - 0.64, y + 0.036, c[1], X, Z); const x0i = 0.32, x1i = w - 0.32, z0i = 0.32, z1i = d - 0.32, m = d / 2, in2 = c[2] ?? c[0], n = Math.max(1, Math.round(w / 1.1)); q(x0i, z0i, x1i, m - 0.16, in2); q(x0i, m + 0.16, x1i, z1i, in2); let at = x0i; for (let i = 0; i < n; i++) { const e = ((i + 0.5) * w) / n; if (e - 0.16 < at || e + 0.16 > x1i) continue; q(at, m - 0.16, e - 0.16, m + 0.16, in2); q(e - 0.16, m - 0.16, e + 0.16, m + 0.16, c[1]); at = e + 0.16; } q(at, m - 0.16, x1i, m + 0.16, in2); }
    return this;
  }
  /** Segnaletica dipinta: frecce, strisce. */
  paint(x0: number, z0: number, x1: number, z1: number, c: number, y = 0) { const k = this.k; x0 *= k; z0 *= k; x1 *= k; z1 *= k; this.chunk(x0 + this.ox, z0 + this.oz).flat.quad(x0 + this.ox, z0 + this.oz, x1 + this.ox, z1 + this.oz, y + this.oy + 0.012, c); return this; }
  arrow(x: number, z: number, d: Dir, c = C.yellow, y = 0, k = 1) {
    x *= this.k; z *= this.k; const s = this.chunk(x + this.ox, z + this.oz).flat; const m: [number, number][] = [[-0.16, -0.6], [0.16, -0.6], [0.16, 0.05], [0.42, 0.05], [0, 0.6], [-0.42, 0.05], [-0.16, 0.05]];
    s.push(x + this.ox, y + this.oy + 0.008, z + this.oz, dirAng(d), 0, 0, k).extrude(m, 0.012, c, 0, 0.012, 0, { rx: Math.PI / 2, g: 0.12 }).pop(); return this;
  }
  water(x0: number, z0: number, x1: number, z1: number, o: { y?: number; kind?: 'water' | 'oil'; a?: number; b?: number; hi?: number } = {}) {
    const k = this.k; x0 *= k; z0 *= k; x1 *= k; z1 *= k; const y = (o.y ?? -0.45) + this.oy, kind = o.kind ?? 'water', g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: new THREE.Color(o.a ?? (kind === 'oil' ? 0xf2a53a : 0x2fa8d8)) }, b: { value: new THREE.Color(o.b ?? (kind === 'oil' ? 0xffd05e : 0x5fd0ee)) }, h: { value: new THREE.Color(o.hi ?? (kind === 'oil' ? 0xfff0b0 : 0xe8fbff)) }, dim: { value: this.L.theme.hemi < 1.3 ? 0.6 : 1 } },
      vertexShader: 'varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform float t,dim; uniform vec3 a,b,h; varying vec2 p; void main(){ vec2 q=p*1.55; float w=sin(q.x*1.7+t*1.1+sin(q.y*1.3+t*.7)*1.4)+sin(q.y*2.1-t*.9+sin(q.x*1.1-t*.5)*1.6); float l=smoothstep(.10,.0,abs(w-.55)); vec3 c=mix(a,b,step(.0,w)*.55+.2*step(1.2,w)); c=mix(c,h,l*.7); gl_FragColor=vec4(c*dim,1.);\n#include <colorspace_fragment>\n}' });
    waterMats.push(m); const M = new THREE.Mesh(g, m); M.position.set((x0 + x1) / 2 + this.ox, y, (z0 + z1) / 2 + this.oz); this.L.root.add(M); this.L.own(g); this.L.own({ dispose: () => { m.dispose(); waterMats.splice(waterMats.indexOf(m), 1); } });
    this.L.zones.push({ r: [x0 + this.ox, z0 + this.oz, x1 + this.ox, z1 + this.oz], y0: y - 9, y1: y - 0.12, kind });
    return this;
  }

  // ───────────── muri, scale, ringhiere ─────────────
  wall(x0: number, z0: number, x1: number, z1: number, o: { h?: number; c?: number; cap?: number; y?: number; t?: number; coll?: number; base?: number; tex?: TexName; /** di quanto la faccia si sposta verso la propria stanza, e di quanto è più corta: due pareti nello stesso posto non si contendono i pixel */ lean?: number; trim?: number } = {}) {
    const k = this.k; x0 *= k; z0 *= k; x1 *= k; z1 *= k; const h = o.h ?? 0.75, t = o.t ?? 0.3, y = (o.y ?? 0) + this.oy, c = o.c ?? 0xe8d9bd, cap = o.cap ?? C.white, hor = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = hor ? x1 - x0 : z1 - z0;
    if (len <= 0.01) return this;
    const n = Math.max(1, Math.ceil(len / 13));
    for (let i = 0; i < n; i++) {
      const cut = o.trim ?? 0, lean = o.lean ?? 0, a0 = (len * i) / n + (i ? 0 : cut), a1 = (len * (i + 1)) / n - (i < n - 1 ? 0 : cut), m = (a0 + a1) / 2 / len, X = (hor ? x0 + len * m : x0 + lean) + this.ox, Z = (hor ? z0 + lean : z0 + len * m) + this.oz, L = a1 - a0, ch = this.chunk(X, Z), hi = h > 1.4, s = hi && hor ? ch.tall : ch.cast, bx = (w: number, hh: number, dy: number, col: number, q: Opt) => s.box(hor ? L + w * 0.12 : t + w, hh, hor ? t + w : L + w * 0.12, col, X, y + dy, Z, q); s.wall = hi && hor;
      bx(0, h, 0, c, { b: 0.02, sh: hi ? 0.32 : 0.2, t: o.tex ?? this.wallTex }); s.box(hor ? L + 0.02 : t + 0.1, 0.1, hor ? t + 0.1 : L + 0.02, cap, X, y + h - 0.03 - cut * 0.5, Z, { b: 0.025 });
      // parete vera: zoccolo di legno, corrimano, cornice in alto
      if (hi) { const w = o.base ?? shade(mix(c, C.woodD, 0.55), 0.92); bx(0.09, 0.98, 0, w, { b: 0.015, t: 'wood' }); bx(0.16, 0.09, 0.96, cap, { b: 0.03 }); bx(0.15, 0.2, 0, shade(w, 0.72), { b: 0.02, t: 'wood' }); bx(0.12, 0.16, h - 0.5, cap, { b: 0.04 }); bx(0.2, 0.12, h - 0.14, cap, { b: 0.04 }); }
      s.wall = false;
    }
    this.L.addSolid({ x0: (hor ? x0 : x0 - t / 2) + this.ox, z0: (hor ? z0 - t / 2 : z0) + this.oz, x1: (hor ? x1 : x0 + t / 2) + this.ox, z1: (hor ? z0 + t / 2 : z1) + this.oz, y0: y - 0.5, y1: y + (o.coll ?? Math.max(h, 5)), on: true, tag: 'wall' });
    return this;
  }
  /** Solido invisibile. */
  block(x0: number, z0: number, x1: number, z1: number, y = 0, h = 5) { this.solid(x0, z0, x1, z1, y - 0.5, y + h, 'wall'); return this; }
  rail(x0: number, z0: number, x1: number, z1: number, o: { y?: number; c?: number; post?: number; h?: number } = {}) {
    const K = this.k; x0 *= K; z0 *= K; x1 *= K; z1 *= K; const y = (o.y ?? 0) + this.oy, h = o.h ?? 0.85, c = o.c ?? C.white, p = o.post ?? C.woodL, hor = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = hor ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) { const X = (hor ? x0 + (len * i) / n : x0) + this.ox, Z = (hor ? z0 : z0 + (len * i) / n) + this.oz; this.chunk(X, Z).cast.box(0.12, h, 0.12, p, X, y, Z); if (i < n) { const mx = hor ? X + len / n / 2 : X, mz = hor ? Z : Z + len / n / 2; for (const k of [h * 0.5, h * 0.92]) this.chunk(X, Z).cast.box(hor ? len / n : 0.07, 0.08, hor ? 0.07 : len / n, c, mx, y + k, mz, { b: 0.015 }); } }
    this.solidW(hor ? x0 : x0 - 0.12, hor ? z0 - 0.12 : z0, hor ? x1 : x0 + 0.12, hor ? z0 + 0.12 : z1, (o.y ?? 0) - 0.3, (o.y ?? 0) + 5, 'rail'); return this;
  }
  /** Scala: parte da (x,z) a quota y0 e avanza in `d` fino a y1. Restituisce la lunghezza occupata. */
  stairs(x: number, z: number, d: Dir, w: number, y0: number, y1: number, o: { c?: number; c2?: number; run?: number } = {}) {
    const k = this.k; x *= k; z *= k; w *= k; const n = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.25)), run = (o.run ?? 0.5) * k, [dx, dz] = DV[d], c = o.c ?? C.woodL, c2 = o.c2 ?? C.wood, lo = Math.min(y0, y1) - 0.7; this.flights.push({ x: x + this.ox, z: z + this.oz, d, w, n, run, y0: y0 + this.oy, y1: y1 + this.oy });
    for (let i = 0; i < n; i++) {
      const y = y0 + ((y1 - y0) * (y1 > y0 ? i + 1 : i)) / n, cx = x + dx * (i + 0.5) * run, cz = z + dz * (i + 0.5) * run, sx = dx ? run : w, sz = dz ? run : w, X = cx + this.ox, Z = cz + this.oz, s = this.chunk(X, Z).cast;
      s.box(sx, y - lo - 0.08, sz, c2, X, lo + this.oy, Z, { b: 0.01, sh: 0.4 }).box(sx + (dx ? 0.05 : 0.08), 0.1, sz + (dz ? 0.05 : 0.08), c, X, y - 0.1 + this.oy, Z, { b: 0.02 });
      this.solidW(cx - sx / 2, cz - sz / 2, cx + sx / 2, cz + sz / 2, lo, y, 'stair');
    }
    return (n * run) / k;
  }
  /** scale costruite, in coordinate vere: servono a metterci i corrimano */ flights: { x: number; z: number; d: Dir; w: number; n: number; run: number; y0: number; y1: number }[] = [];
  /** stanze costruite, in coordinate vere: servono a metterci le lampade */ rooms: { r: Rect; y: number; hN: number }[] = [];
  room(x0: number, z0: number, x1: number, z1: number, o: RoomOpt = {}) {
    const y = o.y ?? 0; this.rooms.push({ r: this.R([x0, z0, x1, z1]), y: y + this.oy, hN: (o.hN ?? 2.5) + TALL }); this.floor(x0, z0, x1, z1, { y, st: o.st, c: o.c, th: o.th, side: o.side, tag: o.tag });
    const e = 0.15 / this.k, wc = o.wall ?? 0xe9d6b4, cap = o.cap ?? C.white, hN = (o.hN ?? 2.5) + TALL;
    const seg = (k: WallKind, a: number, b: number, gaps: Gap[] | undefined, f: (p: number, q: number) => void) => { if (k === '-') return; let s = a; for (const [g0, g1] of (gaps ?? []).slice().sort((m, n) => m[0] - n[0])) { if (g0 > s) f(s, g0); s = Math.max(s, g1); } if (b > s) f(s, b); };
    const put = (k: WallKind, a0: number, b0: number, a1: number, b1: number, s: number) => { const q = { c: wc, cap, y, lean: s * 0.02, trim: s > 0 ? 0.014 : 0 }; if (k === 'H') this.wall(a0, b0, a1, b1, { h: hN, ...q }); else if (k === 'M') this.wall(a0, b0, a1, b1, { h: 1.3, ...q }); else if (k === 'L') this.wall(a0, b0, a1, b1, { h: 0.6, ...q }); else if (k === 'R') this.rail(a0, b0, a1, b1, { y }); else if (k === 'X') this.block(Math.min(a0, a1) - e, Math.min(b0, b1) - e, Math.max(a0, a1) + e, Math.max(b0, b1) + e, y); };
    const L = (a: number) => (a === x0 ? a - 2 * e : a), R = (a: number) => (a === x1 ? a + 2 * e : a); // gli angoli si chiudono
    seg(o.N ?? 'H', x0, x1, o.gN, (a, b) => put(o.N ?? 'H', L(a), z0 - e, R(b), z0 - e, 1)); seg(o.S ?? 'L', x0, x1, o.gS, (a, b) => put(o.S ?? 'L', L(a), z1 + e, R(b), z1 + e, -1));
    seg(o.W ?? 'H', z0, z1, o.gW, (a, b) => put(o.W ?? 'H', x0 - e, a, x0 - e, b, 1)); seg(o.E ?? 'H', z0, z1, o.gE, (a, b) => put(o.E ?? 'H', x1 + e, a, x1 + e, b, -1));
    return this;
  }
  // ───────────── arredi statici ─────────────
  prop(g: THREE.BufferGeometry, x: number, z: number, o: { r?: number; y?: number; s?: number; solid?: boolean | [number, number, number]; flat?: boolean; rx?: number; rz?: number } = {}) {
    const y = (o.y ?? 0) + this.oy, X = x * this.k + this.ox, Z = z * this.k + this.oz, k = o.s ?? 1, m = new THREE.Matrix4().compose(new THREE.Vector3(X, y, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.r ?? 0, o.rz ?? 0, 'YXZ')), new THREE.Vector3(k, k, k)), c = this.chunk(X, Z);
    if (!g.boundingBox) g.computeBoundingBox(); (o.flat ? c.flat : g.boundingBox!.max.y * k > 1.5 && !o.rx ? c.tall : c.cast).merge(g, m);
    if (o.solid !== false) {
      if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; let hw = Math.max(-b.min.x, b.max.x) * k, hd = Math.max(-b.min.z, b.max.z) * k, h = b.max.y * k;
      if (Array.isArray(o.solid)) [hw, hd, h] = o.solid; else { const cs = Math.abs(Math.cos(o.r ?? 0)), sn = Math.abs(Math.sin(o.r ?? 0)), a = hw * cs + hd * sn, e = hw * sn + hd * cs, diag = cs > 0.05 && sn > 0.05 ? 0.85 : 1; hw = a * diag * 0.94; hd = e * diag * 0.94; }
      x *= this.k; z *= this.k; this.solidW(x - hw, z - hd, x + hw, z + hd, (o.y ?? 0) - 0.1, (o.y ?? 0) + h, 'prop');
    }
    return this;
  }
  /** Decorazione senza collisione. */
  deco(g: THREE.BufferGeometry, x: number, z: number, o: { r?: number; y?: number; s?: number; rx?: number; rz?: number; flat?: boolean } = {}) { return this.prop(g, x, z, { ...o, solid: false }); }
  /** Mesh a sé stante (per oggetti animati a mano). */
  obj(g: THREE.BufferGeometry, x: number, y: number, z: number, cast = true) { const m = mesh(g, cast, MAT); m.position.set(x * this.k + this.ox, y + this.oy, z * this.k + this.oz); this.L.root.add(m); return m; }
  /** Testo su pannello (cartelloni, prezzi, WANTED). */
  text(lines: string | string[], x: number, y: number, z: number, w: number, h: number, o: { ry?: number; rx?: number; bg?: string; fg?: string; size?: number; border?: string; glow?: boolean; draw?: (c: CanvasRenderingContext2D, w: number, h: number) => void } = {}) {
    const m = textPanel(lines, w, h, o); m.mesh.position.set(x * this.k + this.ox, y + this.oy, z * this.k + this.oz); m.mesh.rotation.set(o.rx ?? 0, o.ry ?? 0, 0, 'YXZ'); this.L.root.add(m.mesh); this.L.own(m); return m.mesh;
  }
  // ───────────── logica ─────────────
  R(r: Rect): Rect { const k = this.k; return [r[0] * k + this.ox, r[1] * k + this.oz, r[2] * k + this.ox, r[3] * k + this.oz]; }
  on(r: Rect, fn: () => void, o: { once?: boolean; reset?: boolean; y0?: number; y1?: number } = {}) { return this.L.on(this.R(r), fn, { ...o, y0: o.y0 === undefined ? undefined : o.y0 + this.oy, y1: o.y1 === undefined ? undefined : o.y1 + this.oy }); }
  cam(r: Rect, cam: CamPreset, y0 = -99, y1 = 99) { this.L.zones.push({ r: this.R(r), y0, y1, kind: 'cam', cam: cam.fix ? { ...cam, fix: [cam.fix[0] * this.k + this.ox, cam.fix[1] + this.oy, cam.fix[2] * this.k + this.oz] } : cam }); return this; }
  zone(kind: Zone['kind'], r: Rect, o: { vx?: number; vz?: number; y0?: number; y1?: number; s?: string } = {}) { this.L.zones.push({ r: this.R(r), kind, y0: -99, y1: 99, ...o }); return this; }
  spawn(x: number, z: number, d: Dir = 'S', y = 0) { this.L.spawn = { x: x * this.k + this.ox, y: y + this.oy, z: z * this.k + this.oz, a: dirAng(d) }; return this; }
  /** Percorso di riferimento: lo usa il bot di collaudo per dimostrare che il reparto è finibile. */
  route(...p: RoutePt[]) { for (const [x, z, a] of p) this.L.route.push([x * this.k + this.ox, z * this.k + this.oz, a]); return this; }
  /** Il negozio che si vede attorno e sotto al percorso. */ back: BackKind | null = null; backOpt: { drop?: number; margin?: number; seed?: number } = {};
  /** dove si vede il piano di sotto (lo decide il terreno attorno alle stanze) */ protected pits: ((x: number, z: number, r: number) => boolean) | null = null;
  finish() {
    if (this.back) backdrop(this.L, this.back, { ...this.backOpt, pits: this.pits });
    for (const { cast, flat, tall } of this.chunks.values()) {
      if (!tall.empty) { const g = this.L.own(tall.build()), m = mesh(g, true, MAT_CUT); m.matrixAutoUpdate = false; this.L.root.add(m); }
      if (!flat.empty) { const g = this.L.own(flat.build()), m = mesh(g, false); m.matrixAutoUpdate = false; this.L.root.add(m); }
      if (!cast.empty) { const g = this.L.own(cast.build()), m = mesh(g, true); m.matrixAutoUpdate = false; this.L.root.add(m); }
    }
    this.chunks.clear(); return this.L;
  }
}

const _a = new THREE.Color(), _b = new THREE.Color();
export const shade = (c: number, k: number) => { if (k === 1) return c; _a.set(c); return _a.setRGB(Math.min(1, _a.r * k), Math.min(1, _a.g * k), Math.min(1, _a.b * k)).getHex(); };
export const mix = (a: number, b: number, t: number) => _a.set(a).lerp(_b.set(b), t).getHex();
const pickC = (r: () => number, a: number[]) => a[(r() * a.length) | 0];

/** Pannello con testo disegnato su canvas. */
export function textPanel(lines: string | string[], w: number, h: number, o: { bg?: string; fg?: string; size?: number; border?: string; glow?: boolean; draw?: (c: CanvasRenderingContext2D, w: number, h: number) => void } = {}) {
  const px = Math.min(128, 512 / Math.max(w, h)), W = Math.round(w * px), H = Math.round(h * px), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!;
  if (o.bg !== 'none') { c.fillStyle = o.bg ?? '#ffcc3d'; c.fillRect(0, 0, W, H); }
  if (o.border) { c.strokeStyle = o.border; c.lineWidth = Math.max(4, H * 0.05); c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, W - c.lineWidth, H - c.lineWidth); }
  if (o.draw) o.draw(c, W, H);
  const L = (Array.isArray(lines) ? lines : lines ? [lines] : []).map((t) => T(t));
  if (L.length) { let s = o.size ? o.size * px : (H / L.length) * 0.72; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.fg ?? '#23232d'; const fit = () => { c.font = `${s}px "Lilita One", "Arial Black", sans-serif`; return Math.max(...L.map((t) => c.measureText(t).width)); }; while (fit() > W * 0.9 && s > 6) s *= 0.93; L.forEach((t, i) => c.fillText(t, W / 2, (H * (i + 0.5)) / L.length + s * 0.05)); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = new THREE.PlaneGeometry(w, h), mat = o.glow || o.bg === 'none' ? new THREE.MeshBasicMaterial({ map: tex, transparent: o.bg === 'none' }) : new THREE.MeshLambertMaterial({ map: tex, transparent: false }); const m = new THREE.Mesh(g, mat); m.receiveShadow = false;
  return { mesh: m, dispose() { tex.dispose(); g.dispose(); mat.dispose(); } };
}
export { F, C };
