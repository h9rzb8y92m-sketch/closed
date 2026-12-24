// Arredatore automatico: riempie le stanze di mobili plausibili lungo i muri e in mezzo, sempre fuori dal percorso.
// Una parte è finta scenografia, una parte è una trappola identica che a ogni vita decide se comportarsi bene.
import type * as THREE from 'three';
import { C, F } from '../graphics/MeshFactory';
import { G } from '../core/ctx';
import { insane } from '../core/Insane';
import { Dir, Rect, dirAng, rng } from '../core/util';
import type { Kit } from './Kit';
import type { Trap } from '../entities/Traps';

export type DressKind = 'living' | 'bed' | 'bath' | 'garden' | 'patio' | 'work' | 'kitchen' | 'diner' | 'dark' | 'depot' | 'kids' | 'xmas' | 'office';
export interface Dress { k: DressKind; y?: number; /** quanto riempire i muri 0..1 */ wall?: number; /** arredi in mezzo ogni 10 m² */ mid?: number; /** quota di trappole tra gli arredi vicini al percorso */ live?: number; /** probabilità che una di queste sia cattiva in una vita */ odds?: number; seed?: number; pics?: boolean }
type Live = (b: Kit, x: number, z: number, d: Dir, y: number) => Trap;
interface Piece { w: number; d: number; h: number; g: THREE.BufferGeometry; live?: Live; box?: [number, number, number] }
type Make = (r: () => number, p: <T>(a: T[]) => T) => Piece;
const COL = [C.red, C.teal, C.blue, C.orange, C.yellow, C.purple, C.pink, C.green];

const M: Record<string, Make> = {
  shelf: (r, p) => { const w = p([1.6, 2, 2.4]), h = 2.4 + r() * 0.7, c = p([C.wood, C.white, C.walnut, C.teal, C.red]), seed = 1 + ((r() * 12) | 0), H = Math.round(h * 5) / 5; return { w, d: 0.6, h: H, g: F.shelf(w, H, 0.6, c, seed), live: (b, x, z, d, y) => b.shelf(x, z, { dir: d, w, h: H, d: 0.6, color: c, seed, y, lead: 0.2 }) }; },
  ward: (r, p) => { const h = 2.7; void r; const c = p([C.walnut, C.white, 0x7a5a8a]); return c === C.walnut ? { w: 1.7, d: 0.8, h, g: F.wardrobe(1.6, 2.4, c), live: (b, x, z, d, y) => b.slap(x, z, { dir: d, c, y }) } : { w: 1.7, d: 0.8, h, g: F.wardrobe(1.6, 2.4, c), live: (b, x, z, d, y) => b.slap(x, z, { dir: d, c, y }) }; },
  dresser: () => ({ w: 1.5, d: 0.75, h: 1.2, g: F.dresser(1.5, 1.2, 3), live: (b, x, z, d, y) => b.popper(x, z, { dir: d, kind: 'drawer', y, color: C.white, reach: 2.1, rest: 1 }) }),
  sofa: (_r, p) => { const c = p(COL); return { w: 2.5, d: 1.05, h: 1.1, g: F.sofa(c, 2.4), live: (b, x, z, d, y) => b.sofa(x, z, { dir: d, color: c, y }) }; },
  arm: (_r, p) => ({ w: 1.15, d: 1, h: 1, g: F.armchair(p(COL)) }), plant: (r) => ({ w: 0.6, d: 0.6, h: 1.2, g: F.plant((r() * 3) | 0, C.white) }), topi: (r) => { const k = (r() * 3) | 0; return { w: 0.7, d: 0.7, h: 1.9, g: F.topiary(k), live: k === 1 ? (b, x, z, _d, y) => b.leaper(x, z, { kind: 'topi', y, max: 3 }) : undefined }; },
  lamp: (_r, p) => { const c = p([C.red, C.yellow, C.teal]); return { w: 0.6, d: 0.6, h: 1.9, g: lampG(c), live: (b, x, z, d, y) => b.lamp(x, z, { color: c, y, face: d, reach: 9, aim: 1.0, rest: 1.1 }) }; },
  office: (_r, p) => { const c = p([C.blue, C.red, C.teal, C.greyD]); return { w: 0.7, d: 0.7, h: 1, g: F.officeChair(c), live: (b, x, z, d, y) => b.chair(x, z, { dir: d, kind: 'office', color: c, y }) }; },
  stool: (_r, p) => { const c = p(COL); return { w: 0.6, d: 0.6, h: 0.6, g: F.stool(c), live: (b, x, z, d, y) => b.chair(x, z, { dir: d, kind: 'stool', color: c, y, tele: 0.2 }) }; },
  chair: (_r, p) => { const c = p(COL); return { w: 0.65, d: 0.65, h: 1, g: F.chair(C.woodL, c), live: (b, x, z, d, y) => (G.level.id % 2 ? b.creep(x, z, { kind: 'chair', c, y }) : b.chair(x, z, { dir: d, kind: 'chair', color: c, y })) }; },
  night: (_r, p) => { const c = p([C.teal, C.red, C.yellow]); return { w: 0.7, d: 0.6, h: 0.7, g: F.nightstand(C.white, c), live: (b, x, z, d, y) => b.chair(x, z, { dir: d, kind: 'night', color: c, y }) }; },
  coat: () => ({ w: 0.7, d: 0.7, h: 1.9, g: F.coatRack(), live: (b, x, z, _d, y) => b.arms(x, z, { y, reach: 2.8 }) }),
  table: () => ({ w: 1.3, d: 0.9, h: 0.55, g: F.coffeeTable() }), vase: (_r, p) => ({ w: 0.6, d: 0.6, h: 0.85, g: F.vase(p(COL)) }), stack: (r) => ({ w: 0.7, d: 0.5, h: 0.65, g: F.stack(1 + ((r() * 5) | 0)) }), cush: (r) => ({ w: 0.9, d: 0.9, h: 0.95, g: F.cushions(1 + ((r() * 5) | 0)) }), clock: () => ({ w: 0.8, d: 0.6, h: 2.3, g: F.gclock() }), piano: () => ({ w: 1.7, d: 1.5, h: 1.2, g: F.piano() }),
  bed: (_r, p) => { const c = p([C.blue, C.red, C.teal, C.purple]); return { w: 1.8, d: 2.45, h: 1, g: F.bed(1.7, c), live: (b, x, z, d, y) => b.fold(x, z, { dir: d, c, y }) }; }, mirror: () => ({ w: 1.15, d: 0.5, h: 2.2, g: F.mirror() }), tag: (_r, p) => ({ w: 0.4, d: 0.4, h: 0.8, g: F.priceTag(p([C.yellow, C.red])) }),
  toilet: () => ({ w: 0.8, d: 0.95, h: 1, g: F.toilet() }), tub: () => ({ w: 1.05, d: 2.05, h: 0.7, g: F.tub() }), sink: (_r, p) => ({ w: 1.25, d: 0.7, h: 1, g: F.sink(p([C.teal, C.white, C.navy])) }), washer: () => ({ w: 1, d: 1.2, h: 1.1, g: F.washer() }),
  gnome: (_r, p) => { const c = p([C.red, C.green, C.yellow, C.blue]); return { w: 0.65, d: 0.65, h: 1.2, g: F.gnome(c), live: (b, x, z, _d, y) => b.creep(x, z, { kind: 'gnome', c, y }) }; },
  bush: () => ({ w: 2, d: 0.7, h: 1, g: F.shrubrow(2) }), hedge: () => ({ w: 2, d: 0.7, h: 1, g: F.hedge(2, 1, 0.6) }), bbq: () => ({ w: 0.9, d: 0.9, h: 1.1, g: F.bbq(), live: (b, x, z, _d, y) => b.leaper(x, z, { kind: 'bbq', y, max: 3 }) }), hose: () => ({ w: 1, d: 1, h: 0.45, g: F.parasolbase() }), palm: () => ({ w: 0.8, d: 0.8, h: 2.6, g: F.deadTree() }), crate: () => ({ w: 1, d: 1, h: 0.95, g: F.crate() }),
  umb: (_r, p) => { const c = p([C.red, C.teal, C.yellow, C.purple]); return { w: 0.7, d: 0.7, h: 2.3, g: F.umbrella(c, C.white, true), box: [0.25, 0.25, 2], live: (b, x, z, d, y) => b.lance(x, z, { dir: d, color: c, y, reach: 9 }) }; }, bench: (_r, p) => { const c = p([C.sky, C.orange, C.pink]); return { w: 1, d: 2, h: 0.7, g: F.sunbed(c) }; }, tomb: () => ({ w: 1.4, d: 1.4, h: 1.4, g: F.fountain() }),
  tools: (r) => ({ w: 2.3, d: 0.6, h: 2.3, g: F.toolwall(1 + ((r() * 5) | 0)) }), paints: (r) => ({ w: 1.4, d: 0.5, h: 1.2, g: F.paints(1 + ((r() * 6) | 0)) }), saw: () => ({ w: 1.9, d: 1.1, h: 1.2, g: F.sawbench() }), rack: (r) => { const seed = 1 + ((r() * 6) | 0); return { w: 3, d: 1.1, h: 3.2, g: F.rack(3, 3.2, seed) }; }, box: (r) => { const t = (r() * 4) | 0; return { w: 1.1, d: 1.1, h: 1, g: F.carton(1, 0.9, 1, t) }; }, pile: (r) => ({ w: 2.1, d: 1.6, h: 2.4, g: F.boxPile(1 + ((r() * 8) | 0)) }), troll: (_r, p) => { const c = p([C.blue, C.red]); return { w: 0.9, d: 1.4, h: 1.1, g: F.trolley(c) }; },
  fridge: (_r, p) => { const c = p([C.red, C.teal, C.sky]); return { w: 1.1, d: 0.95, h: 2, g: F.fridge(c), live: c === C.teal ? (b, x, z, _d, y) => b.leaper(x, z, { kind: 'fridge', y, max: 3 }) : undefined }; }, oven: () => ({ w: 1.5, d: 0.8, h: 1.2, g: F.oven(), live: (b, x, z, d, y) => b.popper(x, z, { dir: d, kind: 'oven', y, reach: 2 }) }), counter: (_r, p) => ({ w: 2.1, d: 0.85, h: 1, g: F.counter(2, p([C.orange, C.teal, C.white, C.red])) }), cab: (_r, p) => { const c = p([C.orange, C.teal, C.red]); return { w: 1.5, d: 0.8, h: 1.2, g: F.cabinet(c), live: (b, x, z, d, y) => b.popper(x, z, { dir: d, kind: 'cabinet', color: c, y, reach: 2.4 }) }; }, plates: () => ({ w: 0.6, d: 0.6, h: 0.45, g: F.plates() }), balls: () => ({ w: 1.1, d: 1.1, h: 0.6, g: F.meatballs() }),
  dummy: (r, p) => { const c = p([C.teal, C.red, C.purple, C.navy]); return r() < 0.5 ? { w: 0.7, d: 0.7, h: 1.8, g: F.dummy(c, 1), live: (b, x, z, _d, y) => b.creep(x, z, { kind: 'dummy', c, y }) } : { w: 0.7, d: 0.7, h: 1.8, g: F.dummy(c, 2) }; }, cndl: () => ({ w: 0.6, d: 0.6, h: 1.6, g: F.candelabra() }), curtain: (_r, p) => ({ w: 2.2, d: 0.35, h: 2.4, g: F.curtain(2, p([C.purple, C.red, C.navy])) }),
  bear: (r, p) => { const c = p([0xb07a4a, C.pink, 0x8fa3b8, C.cream]); void r; return { w: 1, d: 0.9, h: 1.3, g: F.bear(1, c), live: (b, x, z, _d, y) => b.creep(x, z, { kind: 'bear', c, y, lethal: 0.4 }) }; }, blocks: (r) => ({ w: 1.5, d: 0.6, h: 1.2, g: F.blocks(1 + ((r() * 7) | 0)) }), tent: (_r, p) => ({ w: 1.9, d: 1.9, h: 2, g: F.tent(p([C.red, C.blue, C.green])) }), horse: (_r, p) => { const c = p([C.pink, C.sky, C.yellow]); return { w: 0.8, d: 1.7, h: 1.6, g: F.horse(c), live: (b, x, z, _d, y) => b.creep(x, z, { kind: 'horse', c, y, speed: 5.6 }) }; }, crib: () => ({ w: 1, d: 1.45, h: 1, g: F.crib() }), bunk: (_r, p) => ({ w: 1.4, d: 2.4, h: 2.3, g: F.bunk(p([C.red, C.blue, C.green]), C.yellow) }), train: () => ({ w: 0.9, d: 1.6, h: 1.2, g: F.train() }),
  tree: () => { const h = 2.4; return { w: 1.4, d: 1.4, h, g: F.xmasTree(h), live: (b, x, z, _d, y) => b.leaper(x, z, { h, y, max: 3 }) }; }, gift: (_r, p) => { const c = p([C.red, C.green, C.sky]), q = c === C.red ? C.gold : C.white; return { w: 0.9, d: 0.9, h: 0.9, g: F.gift(c, q, 0.8), live: (b, x, z, _d, y) => b.gift(x, z, { color: c, color2: q, y, fuse: 0.5 }) }; }, snowman: () => ({ w: 1, d: 1, h: 2, g: F.snowman() }),
  desk: () => ({ w: 1.9, d: 1, h: 0.95, g: F.desk() }), phone: () => ({ w: 1.95, d: 1.8, h: 1.4, g: F.phone() }), filing: (_r, p) => ({ w: 0.75, d: 0.75, h: 1.4, g: F.filing(p([0x6f8792, 0x7a7f92])), live: (b, x, z, d, y) => b.popper(x, z, { dir: d, kind: 'drawer', y, color: 0x9fb3bd, reach: 1.9 }) }), printer: () => ({ w: 1, d: 0.85, h: 1, g: F.printer() }), cooler: () => ({ w: 0.6, d: 0.6, h: 1.5, g: F.cooler() }),
};
/** lampada intera (base + testa) per le copie innocue */
const lampG = (c: number) => F.lampFull(c);
const SET: Record<DressKind, { wall: string[]; mid: string[] }> = {
  living: { wall: ['shelf', 'shelf', 'ward', 'dresser', 'sofa', 'sofa', 'arm', 'lamp', 'plant', 'clock', 'piano', 'mirror', 'topi'], mid: ['table', 'arm', 'office', 'stool', 'coat', 'plant', 'vase', 'stack', 'cush', 'tag', 'night', 'sofa', 'dummy'] },
  bed: { wall: ['bed', 'bed', 'ward', 'ward', 'dresser', 'night', 'mirror', 'lamp', 'shelf', 'curtain'], mid: ['cush', 'stool', 'night', 'plant', 'bed', 'arm', 'coat', 'tag', 'dummy'] },
  bath: { wall: ['toilet', 'toilet', 'sink', 'sink', 'tub', 'washer', 'mirror', 'curtain', 'plant'], mid: ['toilet', 'toilet', 'tub', 'stool', 'vase', 'plant', 'tag'] },
  garden: { wall: ['bush', 'bush', 'hedge', 'topi', 'gnome', 'umb', 'crate'], mid: ['gnome', 'gnome', 'gnome', 'bush', 'topi', 'hose', 'bbq', 'tomb', 'crate', 'plant'] },
  patio: { wall: ['bush', 'topi', 'bench', 'umb', 'gnome', 'bbq'], mid: ['umb', 'bench', 'bbq', 'gnome', 'stool', 'chair', 'hose', 'plant', 'tomb'] },
  work: { wall: ['tools', 'tools', 'rack', 'paints', 'shelf', 'pile', 'cab'], mid: ['paints', 'saw', 'box', 'crate', 'troll', 'stool', 'box', 'dummy'] },
  kitchen: { wall: ['fridge', 'fridge', 'oven', 'counter', 'counter', 'cab', 'cab', 'sink', 'shelf'], mid: ['counter', 'stool', 'plates', 'balls', 'chair', 'troll', 'tag', 'plant'] },
  diner: { wall: ['counter', 'plant', 'fridge', 'cab', 'topi', 'shelf'], mid: ['chair', 'chair', 'balls', 'plates', 'stool', 'plant', 'vase'] },
  dark: { wall: ['mirror', 'mirror', 'lamp', 'cndl', 'curtain', 'clock', 'shelf', 'ward'], mid: ['dummy', 'dummy', 'cndl', 'lamp', 'coat', 'mirror', 'chair', 'vase'] },
  depot: { wall: ['rack', 'rack', 'rack', 'pile', 'box'], mid: ['pile', 'box', 'box', 'crate', 'troll', 'saw', 'office'] },
  kids: { wall: ['bunk', 'crib', 'shelf', 'bear', 'tent', 'blocks', 'dresser'], mid: ['bear', 'bear', 'blocks', 'horse', 'train', 'tent', 'stool', 'cush', 'crib'] },
  xmas: { wall: ['tree', 'tree', 'gift', 'snowman', 'shelf'], mid: ['tree', 'gift', 'gift', 'snowman', 'bear', 'train'] },
  office: { wall: ['filing', 'filing', 'filing', 'shelf', 'printer', 'cooler', 'plant'], mid: ['phone', 'phone', 'desk', 'office', 'office', 'printer', 'cooler', 'box', 'plant'] },
};

/** I pezzi con cui è arredato il resto del negozio, quello che si vede e non si raggiunge. */
export const pieces = (k: DressKind, r: () => number) => { const p = <T>(a: T[]) => a[(r() * a.length) | 0], S = SET[k]; return M[p(r() < 0.6 ? S.wall : S.mid)](r, p); };

export function dress(b: Kit, R: Rect, y: number, o: Dress) {
  const L = b.L, r = rng((o.seed ?? 0) * 97 + Math.abs(Math.round(R[0] * 7 + R[1] * 13 + y * 3)) + L.id * 5 + 1), pick = <T>(a: T[]) => a[(r() * a.length) | 0], S = SET[o.k], mad = insane() && L.id < 9, live = mad ? 1 : Math.min(1, (o.live ?? 0.6) * 1.3), odds = o.odds ?? 0.42;
  // punti del percorso dentro la stanza, fitti
  const W: [number, number][] = []; for (let i = 1; i < L.route.length; i++) { const [ax, az] = L.route[i - 1], [bx, bz] = L.route[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35)); if (n > 90) continue; for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; if (x > R[0] - 1.5 && x < R[2] + 1.5 && z > R[1] - 1.5 && z < R[3] + 1.5) W.push([x, z]); } }
  const near = (x: number, z: number) => { let bd = 99, q: [number, number] = [x, z + 1]; for (const p of W) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; q = p; } } return { d: bd, q }; };
  const free = (x: number, z: number, hw: number, hd: number, gap: number, m: number) => {
    if (x - hw < R[0] || x + hw > R[2] || z - hd < R[1] || z + hd > R[3]) return false; for (const [ax, az, ar] of L.avoid) if (Math.abs(ax - x) < hw + ar && Math.abs(az - z) < hd + ar) return false; for (const p of W) if (Math.abs(p[0] - x) < hw + gap && Math.abs(p[1] - z) < hd + gap) return false;
    for (const f of L.flags) if (Math.abs(f.x - x) < hw + 1.1 && Math.abs(f.z - z) < hd + 1.1) return false; for (const f of L.flags) if (Math.abs(f.sx - x) < hw + 1.15 && Math.abs(f.sz - z) < hd + 1.15 && Math.abs(f.y - y) < 2) return false; for (const i of L.items) if (Math.abs(i.x - x) < hw + 0.9 && Math.abs(i.z - z) < hd + 0.9 && Math.abs(i.y - y) < 2) return false;
    for (const t of L.traps) if (Math.abs(t.y - y) < 1.5 && Math.abs(t.x - x) < hw + 1.0 && Math.abs(t.z - z) < hd + 1.0) return false;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (Math.abs(L.floorAt(x + i * hw, z + j * hd, y + 0.4) - y) > 0.12) return false; let ok = true; L.near(x, z, Math.max(hw, hd) + m, (s) => { if (s.y1 > y + 0.12 && s.y0 < y + 1.5 && s.x1 > x - hw - m && s.x0 < x + hw + m && s.z1 > z - hd - m && s.z0 < z + hd + m) ok = false; }); return ok;
  };
  const put = (P: Piece, x: number, z: number, d: Dir) => {
    const n = near(x, z), lv = P.live && n.d < (mad ? 6.5 : 4.6) && r() < live; if (lv) { P.live!(b, x, z, d, y).maybe(odds); return; } b.prop(P.g, x, z, { r: dirAng(d) + (P.w < 1 ? (r() - 0.5) * 0.4 : 0), y, solid: P.box ?? [(d === 'E' || d === 'W' ? P.d : P.w) * 0.46, (d === 'E' || d === 'W' ? P.w : P.d) * 0.46, P.h * 0.92] });
  };
  const wall = o.wall ?? 0.85; let last = '';
  for (const side of ['N', 'W', 'E', 'S'] as Dir[]) {
    const hor = side === 'N' || side === 'S', a0 = hor ? R[0] : R[1], a1 = hor ? R[2] : R[3], inn: Dir = side === 'N' ? 'S' : side === 'S' ? 'N' : side === 'W' ? 'E' : 'W'; let a = a0 + 0.15 + r() * 0.5;
    while (a < a1 - 0.6) {
      if (r() > wall) { a += 0.8 + r(); continue; } let k = pick(S.wall); if (k === last) k = pick(S.wall); const P = M[k](r, pick); if (side === 'S' && P.h > 1.25) { a += 0.5; continue; } const c = a + P.w / 2, e = P.d / 2 + 0.1, x = hor ? c : side === 'W' ? R[0] + e : R[2] - e, z = hor ? (side === 'N' ? R[1] + e : R[3] - e) : c, hw = hor ? P.w / 2 : P.d / 2, hd = hor ? P.d / 2 : P.w / 2;
      const bx = hor ? c : side === 'W' ? R[0] - 0.15 : R[2] + 0.15, bz = hor ? (side === 'N' ? R[1] - 0.15 : R[3] + 0.15) : c; const wl = L.blocked(bx, bz, y, 0.05, 0.2) || side === 'S'; if (!wl || !free(x, z, hw, hd, 0.85, 0.03)) { a += 0.45; continue; }
      put(P, x, z, inn); last = k; if (side === 'N' && P.h < 1.3 && o.pics !== false && r() < 0.6 && L.blocked(bx, bz, y, 0.05, 1.8)) b.deco(F.picture(pick([C.teal, C.pink, C.orange, C.purple]), pick([C.yellow, C.white, C.red]), 0.9 + r() * 0.5, 0.7), c, R[1] + 0.08, { y: y + 1.45 }); a += P.w + 0.12 + r() * (1.1 - wall) * 2;
    }
  }
  const n = Math.round((((R[2] - R[0]) * (R[3] - R[1])) / (mad ? 12 : 14.5)) * (o.mid ?? 1)); for (let i = 0, t = 0; i < n && t < n * 14; t++) {
    const P = M[pick(S.mid)](r, pick), x = R[0] + 0.7 + r() * (R[2] - R[0] - 1.4), z = R[1] + 0.7 + r() * (R[3] - R[1] - 1.4); if (P.h > 1.4 && z > R[3] - 2.2) continue; const q = near(x, z).q, dx = q[0] - x, dz = q[1] - z, d: Dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'E' : 'W') : dz > 0 ? 'S' : 'N', sw = d === 'E' || d === 'W'; if (!free(x, z, (sw ? P.d : P.w) / 2, (sw ? P.w : P.d) / 2, 0.95, 0.72)) continue; put(P, x, z, d); i++;
  }
}
