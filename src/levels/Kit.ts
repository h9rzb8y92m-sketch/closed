// Builder + scorciatoie per trappole e oggetti: i file dei reparti restano leggibili come una pianta del negozio.
import { T as tr } from '../core/i18n';
import * as THREE from 'three';
import { Builder, Level, Theme } from './LevelBuilder';
import { G } from '../core/ctx';
import { insane } from '../core/Insane';
import { C, F } from '../graphics/MeshFactory';
import { Dir, Rect, dirAng } from '../core/util';
import { Shape } from '../graphics/Shape';
import type { TexName } from '../graphics/Tex';
import * as T from '../entities/Traps';
import * as I from '../entities/Interactables';
import * as U from '../entities/Bullies';
import { Dress, dress } from './Dresser';
import { terrain } from './Terrain';
import { lights } from './Lights';

/** Quanto sono larghe le stanze rispetto alla pianta disegnata nei file dei reparti (i mobili restano della loro taglia). */
export const WIDE = 1.22;

export class Kit extends Builder {
  constructor(id: number, title: string, sub: string, theme: Theme) { super(new Level(id, title, sub, theme)); G.level = this.L; this.k = id < 9 ? WIDE : 1; }
  /** Lampade a sospensione: cavo, paralume, alone sul pavimento e cono di luce. Le stanze ne ricevono da sole, vedi `lights`. */
  glow: { x: number; y: number; z: number; r: number; c: number; h: number }[] = [];
  /** Forma statica in cui fondere pezzi disegnati a mano (coordinate vere). */
  shape(x: number, z: number, kind: 'cast' | 'flat' | 'tall' = 'flat') { return this.chunk(x, z)[kind]; }
  private X = (x: number) => x * this.k + this.ox; private Z = (z: number) => z * this.k + this.oz; private Y = (y = 0) => y + this.oy;
  private rc<O extends { trig?: Rect | null; rect?: Rect | null }>(o: O): O { const q = { ...o }; if (o.trig) q.trig = this.R(o.trig); if (o.rect) q.rect = this.R(o.rect); return q; }
  /** Copia delle opzioni con alcune misure adattate all'ampiezza della pianta. */
  private sc<O extends object>(o: O, ...n: (keyof O)[]): O { const q = { ...o }; for (const p of n) if (typeof q[p] === 'number') (q as Record<keyof O, unknown>)[p] = (q[p] as number) * this.k; return q; }
  /** Lascia sgombro un punto quando la stanza viene arredata. */
  keep(x: number, z: number, r = 1.2) { this.L.avoid.push([this.X(x), this.Z(z), r]); return this; }
  /** Punto della pianta in coordinate vere. */
  P(x: number, z: number, y = 0) { return { x: this.X(x), y: this.Y(y), z: this.Z(z) }; }
  /** Quota corrente, con x e z in coordinate del reparto. */
  lv(y: number) { return this.at(0, 0, y); }
  // ── oggetti ──
  flag(x: number, z: number, o: { y?: number; d?: Dir; sx?: number; sz?: number } = {}) { const f = new I.Flag(this.X(x), this.Y(o.y), this.Z(z), this.X(o.sx ?? x), this.Z(o.sz ?? z + 0.75), dirAng(o.d ?? 'S')); this.L.flags.push(f); this.L.addItem(f); return f; }
  sign(x: number, z: number, text: string, o: { y?: number; r?: number; t?: string; c?: number } = {}) { return this.L.addItem(new I.Sign(this.X(x), this.Y(o.y), this.Z(z), text, o.r ?? 0, o.t, o.c)); }
  talk(x: number, z: number, label: string, fn: () => void, r = 1.5, y = 0) { return this.L.addItem(new I.Talk(this.X(x), this.Y(y), this.Z(z), label, fn, r)); }
  chest(x: number, z: number, hat: string, o: { y?: number; r?: number; cb?: () => void } = {}) { return this.L.addItem(new I.Chest(this.X(x), this.Y(o.y), this.Z(z), hat, o.r ?? 0, o.cb)); }
  pickup(x: number, z: number, g: THREE.BufferGeometry, flag: string, fn: () => void, o: { y?: number; s?: number } = {}) { return this.L.addItem(new I.Pickup(this.X(x), this.Y(o.y), this.Z(z), g, flag, fn, o.s)); }
  gate(x: number, z: number, w: number, along: 'x' | 'z' = 'x', y = 0) { return this.L.addItem(new I.Gate(this.X(x), this.Y(y), this.Z(z), w * this.k, along)); }
  kiosk(x: number, z: number, set = 'a', o: { y?: number; r?: number } = {}) { return this.L.addItem(new I.Kiosk(this.X(x), this.Y(o.y), this.Z(z), o.r, set)); }
  /** INSANE: la stessa trappola, di turno doppio. Le opzioni del reparto diventano più cattive senza toccare la pianta. */
  private mad<O extends object>(o: O, m: Partial<Record<string, number | [number, number]>>): O { if (!insane() || this.L.id > 8) return o; const q = { ...o } as Record<string, unknown>; for (const [k, v] of Object.entries(m)) q[k] = Array.isArray(v) ? ((q[k] as number) ?? v[0]) * v[1] : (q[k] as number) || v; return q as O; }
  // ── trappole ──
  shelf(x: number, z: number, o: T.ShelfOpt & { y?: number }) { return this.L.add(new T.Shelf(this.X(x), this.Y(o.y), this.Z(z), this.rc(o))); }
  chair(x: number, z: number, o: T.RocketOpt & { y?: number }) { o = this.mad(o, { loop: 5, speed: [17, 1.06], tele: [0.24, 0.9], reach: [14, 1.1] }); return this.L.add(new T.Rocket(this.X(x), this.Y(o.y), this.Z(z), this.sc(this.rc(o), 'reach'))); }
  lamp(x: number, z: number, o: T.LampOpt & { y?: number } = {}) { o = this.mad(o, { aim: [1, 0.88], rest: [0.7, 0.7], reach: [11, 1.06] }); return this.L.add(new T.Lamp(this.X(x), this.Y(o.y), this.Z(z), this.sc(this.rc(o), 'reach'))); }
  press(x: number, z: number, o: T.PressOpt & { y?: number }) { return this.L.add(new T.Press(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'gap'))); }
  sofa(x: number, z: number, o: T.SofaOpt & { y?: number }) { o = this.mad(o, { rest: [0.9, 0.45], reach: [2.7, 1.2], lunge: [2.3, 1.2] }); return this.L.add(new T.Sofa(this.X(x), this.Y(o.y), this.Z(z), o)); }
  roll(x: number, z: number, o: T.RollOpt & { y?: number }) { return this.L.add(new T.Roll(this.X(x), this.Y(o.y), this.Z(z), this.sc(this.rc(o), 'len', 'dist'))); }
  lance(x: number, z: number, o: T.LanceOpt & { y?: number }) { o = this.mad(o, { loop: 4.5, reach: [13, 1.05] }); return this.L.add(new T.Lance(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'reach'))); }
  snap(x: number, z: number, o: T.SnapOpt & { y?: number } = {}) { return this.L.add(new T.Snap(this.X(x), this.Y(o.y), this.Z(z), o)); }
  palm(x: number, z: number, o: T.PalmOpt & { y?: number } = {}) { o = this.mad(o, { period: [1.35, 0.62], reach: [10, 1.15] }); return this.L.add(new T.Palm(this.X(x), this.Y(o.y), this.Z(z), this.rc(o))); }
  popper(x: number, z: number, o: T.PopperOpt & { y?: number }) { o = this.mad(o, { rest: [1.2, 0.5], reach: [2.4, 1.08], trigR: [0.9, 1.1] }); return this.L.add(new T.Popper(this.X(x), this.Y(o.y), this.Z(z), o)); }
  pouf(p: [number, number, number?][], o: T.PoufOpt = {}) { return this.L.add(new T.Pouf(p.map(([x, z, y]) => [this.X(x), this.Y(y), this.Z(z)] as [number, number, number]), o)); }
  arms(x: number, z: number, o: T.ArmsOpt & { y?: number } = {}) { o = this.mad(o, { rest: [0.8, 0.4], reach: [3.4, 1.15] }); return this.L.add(new T.Arms(this.X(x), this.Y(o.y), this.Z(z), o)); }
  laser(x: number, z: number, o: T.LaserOpt & { y?: number }) { return this.L.add(new T.Laser(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'len'))); }
  ball(x: number, z: number, r = 1.15, y = 0) { return this.L.add(new T.PushBall(this.X(x), this.Y(y), this.Z(z), r)); }
  chase(p: [number, number][], o: { r: number; speed: number; trig: Rect; tele?: number; lag?: number; y?: number }) { return this.L.add(new T.ChaseBall(p.map(([x, z]) => [this.X(x), this.Z(z)] as [number, number]), this.Y(o.y), { ...o, trig: this.R(o.trig) })); }
  gift(x: number, z: number, o: T.GiftOpt & { y?: number } = {}) { o = this.mad(o, { fuse: [0.7, 0.75], r: [1.9, 1.15] }); return this.L.add(new T.Gift(this.X(x), this.Y(o.y), this.Z(z), o)); }
  spinner(x: number, z: number, o: { len: number; speed: number; phase?: number; h?: number; geo?: THREE.BufferGeometry; name?: string; y?: number }) { return this.L.add(new T.Spinner(this.X(x), this.Y(o.y), this.Z(z), o)); }
  mower(x0: number, z0: number, x1: number, z1: number, o: Omit<T.MowerOpt, 'tx' | 'tz'> & { y?: number } = {}) { return this.L.add(new T.Mower(this.X(x0), this.Y(o.y), this.Z(z0), { ...o, tx: this.X(x1), tz: this.Z(z1) })); }
  guard(p: [number, number][], o: T.GuardOpt & { y?: number } = {}) { return this.L.add(new T.Guard(p.map(([x, z]) => [this.X(x), this.Z(z)] as [number, number]), this.Y(o.y), o)); }
  drop(x: number, z: number, o: T.DropOpt & { y?: number } = {}) { o = this.mad(o, { delay: [0.32, 0.75], trigR: [1.5, 1.2] }); return this.L.add(new T.Drop(this.X(x), this.Y(o.y), this.Z(z), this.rc(o))); }
  leaper(x: number, z: number, o: T.LeapOpt & { y?: number } = {}) { return this.L.add(new T.Leaper(this.X(x), this.Y(o.y), this.Z(z), o)); }
  pit(x: number, z: number, o: { w: number; d: number; delay?: number; color?: number; safe?: boolean; y?: number; plain?: boolean; t?: TexName }) { return this.L.add(new T.Pit(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'w', 'd'))); }
  raft(x: number, z: number, tx: number, tz: number, o: { T: number; phase?: number; w?: number; d?: number; geo?: THREE.BufferGeometry; y?: number; bob?: number; ty?: number }) { return this.L.add(new T.Raft(this.X(x), this.Y(o.y), this.Z(z), { ...o, tx: this.X(tx), tz: this.Z(tz), ty: o.ty === undefined ? undefined : this.Y(o.ty) })); }
  chaser(x: number, z: number, o: T.ChaserOpt & { y?: number } = {}) { return this.L.add(new T.Chaser(this.X(x), this.Y(o.y), this.Z(z), o)); }
  barrier(x: number, z: number, o: { w?: number; d?: number; h?: number; kind?: 'card' | 'cactus' | 'fence'; ballOnly?: boolean; low?: boolean; y?: number } = {}) { return this.L.add(new T.Barrier(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'w'))); }
  spring(x: number, z: number, o: { vy?: number; vx?: number; vz?: number; color?: number; y?: number } = {}) { return this.L.add(new T.Spring(this.X(x), this.Y(o.y), this.Z(z), o)); }
  fakeFlag(x: number, z: number, o: { path: [number, number][]; speed?: number; onGo?: () => void; y?: number }) { return this.L.add(new T.FakeFlag(this.X(x), this.Y(o.y), this.Z(z), { ...o, path: o.path.map(([a, b]) => [this.X(a), this.Z(b)] as [number, number]) })); }
  vent(x: number, z: number, o: T.VentOpt & { y?: number }) { return this.L.add(new T.Vent(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'w', 'd'))); }
  faller(x: number, z: number, o: { z1: number; speed: number; period: number; phase?: number; kind: 'gift' | 'ball' | 'box' | 'chair'; y?: number }) { return this.L.add(new T.Faller(this.X(x), this.Y(o.y), this.Z(z), { ...o, z1: this.Z(o.z1) })); }
  // ── bulli ──
  trip(x: number, z: number, o: { w: number; d: number; c?: number; c2?: number; y?: number }) { return this.L.add(new U.TripRug(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'w', 'd'))); }
  watch(x: number, z: number, g: THREE.BufferGeometry, o: { y?: number; a?: number; r?: number } = {}) { return this.L.add(new U.Watcher(this.X(x), this.Y(o.y), this.Z(z), g, o.a, o.r)); }
  slap(x: number, z: number, o: { dir: Dir; c?: number; force?: number; reach?: number; push?: Dir; y?: number }) { o = this.mad(o, { reach: [1.9, 1.25], force: [11, 1.12] }); return this.L.add(new U.Slapper(this.X(x), this.Y(o.y), this.Z(z), o)); }
  creep(x: number, z: number, o: { kind?: 'gnome' | 'chair' | 'bear' | 'dummy' | 'horse'; speed?: number; range?: number; c?: number; lethal?: number; y?: number } = {}) { o = this.mad(o, { speed: [4.9, 0.9], range: [9, 1.2] }); return this.L.add(new U.Creeper(this.X(x), this.Y(o.y), this.Z(z), this.sc(o, 'range'))); }
  wild(r: Rect, o: { r?: number; kind?: 'beach' | 'pouf' | 'toy'; c?: number; fury?: number; y?: number } = {}) { const q = this.R(r); /* in INSANE i palloni sono l'ultimo dei problemi: uno su due resta a terra */ if (insane()) return this.L.add(new U.WildBall((q[0] + q[2]) / 2, this.Y(o.y), (q[1] + q[3]) / 2, { ...o, fury: Math.min(1, o.fury ?? 1), rect: q })).maybe(0.4); return this.L.add(new U.WildBall((q[0] + q[2]) / 2, this.Y(o.y), (q[1] + q[3]) / 2, { ...o, rect: q })); }
  slam(x: number, z: number, o: { along?: 'x' | 'z'; w?: number; c?: number; y?: number } = {}) { return this.L.add(new U.SlamDoor(this.X(x), this.Y(o.y), this.Z(z), { ...o, w: (o.w ?? 2.4) * this.k })); }
  shadow(r: Rect, lag = 1.35) { return this.L.add(new U.Shadow(0, this.oy, 0, { rect: this.R(r), lag: insane() ? lag + 0.9 : lag })); }
  fork(p: [number, number][], o: { speed?: number; trig?: Rect; loop?: number; load?: boolean; y?: number; g?: THREE.BufferGeometry; name?: string } = {}) { return this.L.add(new U.Forklift(p.map(([x, z]) => [this.X(x), this.Z(z)] as [number, number]), this.Y(o.y), { ...o, trig: o.trig ? this.R(o.trig) : null })); }
  fold(x: number, z: number, o: { dir: Dir; c?: number; y?: number }) { return this.L.add(new U.FoldBed(this.X(x), this.Y(o.y), this.Z(z), o)); }
  /** Scala mobile: gradini veri più nastro che cambia verso. Restituisce la lunghezza. */
  escal(x: number, z: number, d: Dir, w: number, y0: number, y1: number, mood = 0.5) { const len = this.stairs(x, z, d, w, y0, y1, { c: C.greyL, c2: C.greyD }); this.L.add(new U.Escalator(this.X(x), this.Y(y0), this.Z(z), { dir: d, len: len * this.k, rise: y1 - y0, w: w * this.k, mood })); return len; }
  /** Nastro trasportatore in piano: ogni tanto ci ripensa. */
  belt(x: number, z: number, d: Dir, len: number, w: number, o: { mood?: number; y?: number } = {}) { return this.L.add(new U.Escalator(this.X(x), this.Y(o.y), this.Z(z), { dir: d, len: len * this.k, rise: 0, w: w * this.k, mood: o.mood ?? 0.5 })); }
  /** Pozza: vernice fresca, cera, sugo. Si scivola. */
  slick(x: number, z: number, r: number, c: number) { const q = r * this.k; this.deco(new Shape().disc(q, c, 0, 0.012, 0, { seg: 18, t: 'plastic', g: 0.12 }).disc(q * 0.45, c, q * 0.95, 0.012, q * 0.4, { seg: 12, t: 'plastic', g: 0.12 }).disc(q * 0.3, c, -q * 0.9, 0.012, -q * 0.6, { seg: 10, t: 'plastic', g: 0.12 }).build(), x, z, { flat: true }); return this.zone('ice', [x - r * 0.9, z - r * 0.9, x + r * 0.9, z + r * 0.9], { y0: this.oy - 0.3, y1: this.oy + 0.3 }); }
  /** Attrezzo che si trova in giro: abilità nuova, stesso disprezzo. */
  gain(x: number, z: number, g: THREE.BufferGeometry, id: 'tool' | 'smonta' | 'mobile', name: string, sub: string, cb?: () => void) { return this.pickup(x, z, g, `${this.L.id}.${id}`, () => { const d = G.save.d; if (id === 'tool') d.tool = true; else if (!d.skills.includes(id)) d.skills.push(id); G.save.write(); G.game.found(tr('Hai trovato: {n}!', { n: tr(name) }), sub, g, () => { G.player.refreshLook(); G.hud.refresh(); cb?.(); }); }, { s: 1.4 }); }
  /** Scatolone su cui salire: gradino da saltare. */
  step(x: number, z: number, y: number, w = 2.2, d = 2.2, c = C.card, t: 'card' | 'plastic' = 'card') { const k = this.k; this.deco(new Shape().box(w * k, y + 0.02, d * k, c, 0, 0, 0, { t, b: 0.05 }).build(), x, z); if (t === 'card') this.deco(new Shape().box(w * k * 0.2, 0.012, d * k + 0.01, C.tape, 0, y + 0.015, 0, { b: 0.002 }).build(), x, z); this.solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, -0.2, y, 'plain'); return this; }
  lift(x: number, z: number, o: { ty: number; w?: number; d?: number; speed?: number; y?: number }) { return this.L.add(new U.Lift(this.X(x), this.Y(o.y), this.Z(z), { ...this.sc(o, 'w', 'd'), ty: this.Y(o.ty) })); }
  pusher(x: number, z: number, o: { dir: Dir; w: number; travel: number; speed?: number; trig?: Rect; g?: THREE.BufferGeometry; rest?: number; wind?: number; y?: number }) { return this.L.add(new U.Pusher(this.X(x), this.Y(o.y), this.Z(z), { ...this.sc(o, 'travel'), trig: o.trig ? this.R(o.trig) : null })); }
  floaty(x: number, z: number, o: { w: number; d: number; g: THREE.BufferGeometry; r?: number; t?: number; name?: string; gy?: number; bob?: number; sink?: number; y?: number }) { return this.L.add(new U.Floaty(this.X(x), this.Y(o.y), this.Z(z), o)); }
  pend(x: number, z: number, o: { axis: 'x' | 'z'; len?: number; amp?: number; speed?: number; g?: THREE.BufferGeometry; y?: number }) { return this.L.add(new U.Pendulum(this.X(x), this.Y(o.y), this.Z(z), o)); }
  vac(x: number, z: number, r: Rect, y = 0) { return this.L.add(new U.Vacuum(this.X(x), this.Y(y), this.Z(z), { rect: this.R(r) })); }
  decoy(x: number, z: number, g: THREE.BufferGeometry, a = 0, box: [number, number, number] | null = null, y = 0) { return this.L.add(new U.Decoy(this.X(x), this.Y(y), this.Z(z), g, a, box)); }
  /** Gruppo di arredi identici: a ogni vita ne diventano cattivi da `lo` a `hi`, scelti a caso. */
  cast(lo: number, hi: number, ...t: T.Trap[]) { this.L.casts.push({ t, lo, hi }); t.forEach((q) => (q.odds = 0.99)); return this; }
  /** Televisore: trasmette in diretta l'ultima figuraccia. */
  tv(x: number, z: number, o: { y?: number; r?: number; s?: number; h?: number } = {}) { const s = o.s ?? 1.5, m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.75), new THREE.MeshBasicMaterial({ map: G.regia.tex })), g = new THREE.Group(); m.position.z = 0.06; g.add(m); g.position.set(this.X(x), this.Y(o.y) + (o.h ?? 1.35), this.Z(z)); g.rotation.y = o.r ?? 0; m.rotation.x = -0.12; this.L.root.add(g); this.L.own(m.geometry); this.L.own(m.material as THREE.Material); this.deco(new Shape().box(s + 0.14, s * 0.75 + 0.14, 0.09, C.black, 0, -s * 0.375 - 0.07, 0, { t: 'plastic' }).build(), x, z, { y: (o.y ?? 0) + (o.h ?? 1.35), r: o.r, rx: -0.12 }); return this; }
  /** Arreda da solo una stanza, tenendosi lontano dal percorso: tanti innocenti, qualche infiltrato. */
  dress(r: Rect, o: Dress) { this.jobs.push({ r: this.R(r), y: this.Y(o.y), o }); return this; }
  private jobs: { r: Rect; y: number; o: Dress }[] = [];
  finish() { for (const t of this.L.traps) if (t instanceof U.TripRug) for (const [a, c, d, e, y] of this.rugs) if (t.x > a - 1 && t.x < d + 1 && t.z > c - 1 && t.z < e + 1 && Math.abs(y - t.y) < 0.1) { t.lift = 0.042; t.reset(); } const s = [this.ox, this.oy, this.oz, this.k]; this.ox = this.oy = this.oz = 0; this.k = 1; for (const j of this.jobs) dress(this, j.r, j.y, j.o); if (this.back) { this.pits = terrain(this, this.back); lights(this); } this.punch(); [this.ox, this.oy, this.oz, this.k] = s; return super.finish(); }
  /** Dove c'è una botola il pavimento vero si interrompe: se la botola si apre, si cade davvero. */
  private punch() {
    for (const t of this.L.traps) if (t instanceof T.Pit) { const [a, c, d, e] = t.rect; for (const s of this.L.solids.slice()) { if (!s.on || s.tag === 'prop' || s.tag === 'wall' || s.tag === 'rail' || Math.abs(s.y1 - t.y) > 0.08 || s.x1 <= a || s.x0 >= d || s.z1 <= c || s.z0 >= e) continue; s.on = false; const p = (x0: number, z0: number, x1: number, z1: number) => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01) this.L.addSolid({ ...s, x0, z0, x1, z1, on: true }); }; const m0 = Math.max(c, s.z0), m1 = Math.min(e, s.z1); p(s.x0, s.z0, s.x1, m0); p(s.x0, m1, s.x1, s.z1); p(s.x0, m0, Math.max(a, s.x0), m1); p(Math.min(d, s.x1), m0, s.x1, m1); } }
  }
  /** Arena-agguato: cancelli su, ondate di mobili, cancelli giù quando sono finite. */
  arena(r: Rect, gates: I.Gate[], waves: { x: number; z: number; o?: T.ChaserOpt; d?: number }[][], o: { y?: number; flag?: string; done?: () => void; start?: () => void; say?: string } = {}) {
    const W = waves.map((w) => w.map((c) => ({ c: this.chaser(c.x, c.z, { life: 13, ...c.o, manual: true, y: o.y }), d: c.d ?? 0 }))); let i = -1, over = !!o.flag && G.save.has(o.flag), wait = 0; const set = (u: boolean) => gates.forEach((g) => g.set(u)); if (over) o.done?.();
    this.L.resets.push(() => { if (!over) { i = -1; gates.forEach((g) => g.set(false, true)); } });
    this.on(r, () => { if (over || i >= 0) return; i = 0; wait = 1.1; set(true); G.audio.sfx('alarm'); G.cam.shake(0.3); G.hud.say(o.say ?? 'IMBOSCATA!', 1.6); o.start?.(); });
    this.L.tickers.push((dt) => { if (over || i < 0 || G.player.state === 'dead') return; if (wait > 0) { wait -= dt; if (wait <= 0) W[i].forEach((w) => w.c.launch(w.d)); return; } if (W[i].every((w) => w.c.spent)) { i++; if (i >= W.length) { over = true; if (o.flag) G.save.set(o.flag); set(false); G.audio.sfx('victory'); G.fx.confetti(G.player.pos.x, G.player.pos.y + 1.5, G.player.pos.z, 30); o.done?.(); } else wait = 0.7; } });
    return this;
  }
  /** Annuncio dell'altoparlante quando si entra in un'area (una volta per partita). */
  announce(r: Rect, text: string, sec = 3.4) { return this.on(r, () => { G.audio.sfx('bell'); G.hud.say(text, sec); }, { reset: false }); }
}
export { C, F, G, T, I };
