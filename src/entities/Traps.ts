// Catalogo delle trappole-mobili. Ognuna sembra un arredo qualunque finché non scatta la sua logica.
// Regole comuni: preavviso leggibile, 1 colpo = KO, stato azzerato a ogni respawn.
import * as THREE from 'three';
import { G } from '../core/ctx';
import { F, C } from '../graphics/MeshFactory';
import { MAT, mesh, Shape } from '../graphics/Shape';
import { Dir, DV, Rect, TAU, angDiff, clamp, damp, dirAng, inRect, lerp, rand, smooth } from '../core/util';
import type { TexName } from '../graphics/Tex';
import type { Solid } from '../levels/LevelBuilder';
import type { DeathKind } from './Player';

/** stessa tinta, più scura */ const dim = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const LINE = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false });
const LINE_HOT = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.95, depthWrite: false });
const SHADOW = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false });
const RING = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.7, depthWrite: false });
/** Linea tratteggiata lunga 1 m per segmento: si accorcia con drawRange. */
let dashGeo: THREE.BufferGeometry | null = null;
const dashes = () => {
  if (dashGeo) return dashGeo; const P: number[] = [];
  for (let i = 0; i < 60; i++) { const z = 0.35 + i * 0.5, w = 0.055, e = z + 0.28; P.push(-w, 0, z, -w, 0, e, w, 0, e, -w, 0, z, w, 0, e, w, 0, z); }
  dashGeo = new THREE.BufferGeometry(); dashGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return dashGeo;
};
export class DashLine {
  m = new THREE.Mesh(dashes().clone(), LINE);
  constructor(parent: THREE.Object3D) { this.m.visible = false; this.m.renderOrder = 3; parent.add(this.m); }
  /** Gli indicatori sono stati aboliti: la mira non si vede più. */
  set(on: boolean, len = 0, hot = false) { on = false; this.m.visible = on; if (on) { this.m.geometry.setDrawRange(0, Math.max(0, Math.floor((len - 0.4) / 0.5)) * 6); this.m.material = hot ? LINE_HOT : LINE; } }
}
const discG = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), ringG = new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2);
/** Ombra di preavviso sul punto d'impatto. */
export class Marker {
  s = new THREE.Mesh(discG, SHADOW); r = new THREE.Mesh(ringG, RING);
  constructor(parent: THREE.Object3D) { this.s.renderOrder = 2; this.r.renderOrder = 2; parent.add(this.s, this.r); this.off(); }
  off() { this.s.visible = this.r.visible = false; }
  set(x: number, y: number, z: number, R: number, k: number) { return; this.s.visible = this.r.visible = true; this.s.position.set(x, y + 0.045, z); this.r.position.set(x, y + 0.05, z); this.s.scale.setScalar(Math.max(0.05, R * k)); this.r.scale.setScalar(R); }
}

export abstract class Trap {
  root = new THREE.Group(); range = 30; awake = false; hidden = false; always = false; dead = false; hitR = 0.6; tm = 0; st = 0;
  /** ci si cammina sopra: non si incattivisce mai a metà vita, se no può non restare una strada */ ground = false; /** va al passo del giocatore anche quando il reparto corre (chi ripete i suoi movimenti, se accelera, lo raggiunge) */ even = false;
  /** in questa vita è cattivo? */ evil = true; /** probabilità di esserlo, estratta a ogni vita */ odds = 1; /** sta ridendo (o fa finta di muoversi) */ giggle = 0; /** caso di questa vita, 0..1 */ j = 0.5; /** può approfittare di chi è già a terra */ poke = false; smash = false; ballSmash = false;
  protected sol: Solid[] = []; abstract name: string;
  constructor(public x: number, public y: number, public z: number) { this.root.position.set(x, y, z); }
  /** centro per il colpo di brugola */
  get hx() { return this.root.position.x; } get hy() { return this.root.position.y; } get hz() { return this.root.position.z; }
  protected solid(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) { const s: Solid = { x0, z0, x1, z1, y0, y1, on: true, ref: this }; this.sol.push(s); G.level.dyn.push(s); return s; }
  protected go(s: number) { this.st = s; this.tm = 0; }
  maybe(p: number) { this.odds = p; return this; }
  reset() { this.dead = false; this.j = Math.random(); if (this.giggle) { this.giggle = 0; this.root.rotation.z = 0; } this.hidden = false; this.root.visible = this.awake; this.go(0); for (const s of this.sol) s.on = true; }
  tick(dt: number) { this.tm += dt; if (this.giggle > 0) { this.giggle -= dt; this.root.rotation.z = this.giggle > 0 ? Math.sin(G.level.time * 34 + this.x * 3) * 0.075 * Math.min(1, this.giggle * 3) : 0; } if (!this.dead && this.evil && !(this.odds < 1 && this.st === 0 && G.player.sheltered)) this.run(dt); }
  protected abstract run(dt: number): void;
  protected kill(k: DeathKind, dx = 0, dz = 0) { return G.player.kill(k, this.name, dx, dz, false, this); }
  protected near(d: number) { return Math.abs(G.player.pos.y - this.y) < 2.2 && Math.hypot(G.player.pos.x - this.hx, G.player.pos.z - this.hz) < d && G.player.state === 'alive'; }
  onHit(_px: number, _pz: number): boolean { if (!this.smash) return false; this.destroy(); return true; }
  destroy(colors?: number[]) { this.dead = true; this.hidden = true; this.root.visible = false; for (const s of this.sol) s.on = false; const p = this.root.position; G.fx.wood(p.x, p.y + 0.6, p.z, 16, colors); G.audio.sfx('break'); }
  /** Toglie di mezzo l'arredo senza effetti (stato già risolto nel salvataggio). */
  gone() { this.dead = true; this.hidden = true; this.root.visible = false; for (const s of this.sol) s.on = false; }
  dispose() { /* le geometrie appartengono alla cache del reparto */ }
  protected snd(n: string, v = 1) { if (n === 'slam') G.wits?.dodge(this); const d = Math.hypot(this.hx - G.player.pos.x, this.hz - G.player.pos.z); if (d < 24) G.audio.sfx(n, v * clamp(1.25 - d / 22, 0.1, 1)); }
}
const m = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { const o = mesh(g); o.position.set(x, y, z); return o; };

/** 1. Libreria-ghigliottina: oscilla 0.15 s e crolla sul sentiero; una volta giù ci si cammina sopra. */
export class Shelf extends Trap {
  poke = true; name = 'Libreria KROLLA'; private piv = new THREE.Group(); private dir: [number, number]; private trig: Rect; private box: Solid; private o: Required<ShelfOpt>; private landed = false; private feint = false;
  constructor(x: number, y: number, z: number, o: ShelfOpt) {
    super(x, y, z); this.o = { h: 3, w: 2, d: 0.6, lead: 0.8, delay: 0, color: C.wood, seed: 1, trig: null, rise: 0, wardrobe: false, late: false, sure: false, ...o } as Required<ShelfOpt>; const q = this.o; this.dir = DV[q.dir];
    if (q.wardrobe) this.name = 'Armadio TONFOLD';
    const g = q.wardrobe ? F.wardrobe(q.w, q.h - 0.3) : F.shelf(q.w, q.h, q.d, q.color, q.seed); const b = m(g, 0, 0, -q.d / 2); this.piv.add(b); this.piv.position.z = 0; this.root.rotation.y = dirAng(q.dir); this.root.add(this.piv); this.root.position.set(x + this.dir[0] * q.d / 2, y, z + this.dir[1] * q.d / 2);
    const along = this.dir[0] !== 0, hw = q.w / 2; const L = q.lead; const X = x + this.dir[0] * q.d / 2, Z = z + this.dir[1] * q.d / 2, far = q.h + 0.2;
    this.trig = q.trig ?? (along ? [Math.min(X, X + this.dir[0] * far), z - hw - L, Math.max(X, X + this.dir[0] * far), z + hw + L] : [x - hw - L, Math.min(Z, Z + this.dir[1] * far), x + hw + L, Math.max(Z, Z + this.dir[1] * far)]);
    this.box = this.solid(0, 0, 0, 0, y, y + 1); this.standBox();
  }
  private standBox() { const { w, d } = this.o, a = this.dir[0] !== 0; Object.assign(this.box, { x0: this.x - (a ? d : w) / 2, x1: this.x + (a ? d : w) / 2, z0: this.z - (a ? w : d) / 2, z1: this.z + (a ? w : d) / 2, y0: this.y, y1: this.y + this.o.h }); }
  private flatBox() { const { w, h, d } = this.o, a = this.dir[0] !== 0, X = this.root.position.x, Z = this.root.position.z; if (a) Object.assign(this.box, { x0: Math.min(X, X + this.dir[0] * h), x1: Math.max(X, X + this.dir[0] * h), z0: this.z - w / 2, z1: this.z + w / 2 }); else Object.assign(this.box, { z0: Math.min(Z, Z + this.dir[1] * h), z1: Math.max(Z, Z + this.dir[1] * h), x0: this.x - w / 2, x1: this.x + w / 2 }); this.box.y0 = this.y - 0.2; this.box.y1 = this.y + Math.min(0.46, d * 0.75); }
  reset() { super.reset(); this.piv.rotation.set(0, 0, 0); this.standBox(); this.landed = false; this.feint = !this.o.sure && Math.random() < 0.28; }
  fall() { if (this.st === 0) this.go(1); }
  protected run() {
    const p = G.player.pos, q = this.o;
    if (this.st === 0) { if (G.player.state === 'alive' && Math.abs(p.y - this.y) < 1.5 && inRect(p.x, p.z, this.trig)) { this.go(1); if (q.delay > 0.3) this.snd('creak', 0.9); } }
    else if (this.st === 1) { this.piv.rotation.z = Math.sin(this.tm * 60) * (q.delay > 0.3 ? 0.055 : 0.03); if (this.tm > 0.1 + q.delay + this.j * 0.2) { if (this.feint) { this.feint = false; this.piv.rotation.z = 0; this.go(5); } else { this.go(2); this.snd('creak'); } } }
    else if (this.st === 5) { if (this.tm > 0.35 + this.j * 0.9) this.go(0); }
    else if (this.st === 2) {
      const a = Math.min(1, this.tm / 0.27), an = a * a * (Math.PI / 2); this.piv.rotation.set(an, 0, 0);
      const ux = this.dir[0], uz = this.dir[1], rx = p.x - this.root.position.x, rz = p.z - this.root.position.z, u = rx * ux + rz * uz, v = Math.abs(rx * uz - rz * ux);
      if (an > 0.35 && u > -0.1 && u < q.h * Math.sin(an) + 0.05 && v < q.w / 2 + 0.12 && (u * Math.cos(an)) / Math.sin(an) < p.y - this.y + 1.05 && p.y < this.y + 1) this.kill('squash', ux, uz);
      if (a >= 1) { this.go(3); this.landed = true; this.flatBox(); this.snd('slam'); if (this.near(14)) G.cam.shake(0.42); for (let i = 0; i < 4; i++) G.fx.dust(this.root.position.x + ux * q.h * (0.2 + i * 0.25), this.y + 0.1, this.root.position.z + uz * q.h * (0.2 + i * 0.25), 4); }
    } else if (this.st === 3 && q.rise > 0 && this.tm > q.rise) { this.box.y1 = this.y - 0.1; this.go(4); this.landed = false; }
    else if (this.st === 4) { const k = clamp(this.tm / 0.6, 0, 1); this.piv.rotation.x = (Math.PI / 2) * (1 - smooth(k)); if (k >= 1 && !this.box.on) this.box.on = true; if (k >= 1) { this.standBox(); this.go(0); } }
  }
  get isDown() { return this.landed; }
}
export interface ShelfOpt { dir: Dir; h?: number; w?: number; d?: number; lead?: number; delay?: number; color?: number; seed?: number; trig?: Rect | null; rise?: number; wardrobe?: boolean; late?: boolean; /** niente finte: quando parte, cade */ sure?: boolean }

/** 2. Sedia/sgabello proiettile: immobile finché non sei allineato, poi siluro. */
export class Rocket extends Trap {
  name = 'Sedia SKIZZA'; private body: THREE.Mesh; private d: [number, number]; private v = 0; private box: Solid; private o: Required<RocketOpt>;
  constructor(x: number, y: number, z: number, o: RocketOpt) {
    super(x, y, z); this.o = { reach: 14, kind: 'office', color: C.blue, speed: 17, tele: 0.24, loop: 0, wide: 0.62, back: false, trig: null, ...o } as Required<RocketOpt>; this.d = DV[o.dir]; this.smash = true;
    const k = this.o.kind; this.body = m(k === 'office' ? F.officeChair(this.o.color) : k === 'stool' ? F.stool(this.o.color) : k === 'night' ? F.nightstand(C.white, this.o.color) : F.chair(C.woodL, this.o.color)); if (k === 'stool') this.name = 'Sgabello SKIZZINO'; if (k === 'night') this.name = 'Comodino RAZZO'; if (k === 'chair') this.name = 'Sedia APPARECKIA';
    this.root.add(this.body); this.root.rotation.y = dirAng(o.dir); this.box = this.solid(x - 0.34, z - 0.34, x + 0.34, z + 0.34, y, y + 1);
  }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.root.scale.setScalar(1); this.body.rotation.set(0, this.o.back ? Math.PI : 0, 0); this.v = 0; }
  protected run(dt: number) {
    const p = G.player.pos, r = this.root.position, [dx, dz] = this.d;
    if (this.st === 0) {
      const a = (p.x - this.x) * dx + (p.z - this.z) * dz, b = Math.abs((p.x - this.x) * dz - (p.z - this.z) * dx);
      const hit = this.o.trig ? inRect(p.x, p.z, this.o.trig) : a > 0.2 && a < this.o.reach && b < this.o.wide;
      if (G.player.state === 'alive' && Math.abs(p.y - this.y) < 1.3 && hit) { this.go(1); this.snd('squeak'); }
    } else if (this.st === 1) { this.body.position.x = Math.sin(this.tm * 90) * 0.05; this.body.rotation.x = -0.12; if (this.tm > this.o.tele * (0.45 + this.j * 1.5)) { this.go(2); this.box.on = false; this.v = 6; this.snd('zoom'); } }
    else if (this.st === 2) {
      this.v = Math.min(this.o.speed * (0.7 + this.j * 0.6), this.v + 70 * dt); r.x += dx * this.v * dt; r.z += dz * this.v * dt; this.body.rotation.x = 0.16; this.body.rotation.y += dt * (this.o.kind === 'office' ? 16 : 0);
      if (Math.random() < 0.5) G.fx.dust(r.x - dx * 0.4, r.y + 0.08, r.z - dz * 0.4, 1);
      if (G.player.circle(r.x, r.z, 0.4, r.y, r.y + 1)) this.kill('launch', dx, dz);
      const w = G.level.blocked(r.x + dx * 0.4, r.z + dz * 0.4, this.y, 0.05, 0.6, this), trav = Math.hypot(r.x - this.x, r.z - this.z);
      if (w || trav > this.o.reach + 3 || G.level.floorAt(r.x, r.z, this.y + 0.6) < this.y - 1.2) { if (this.o.loop) { this.go(3); this.root.visible = false; G.fx.wood(r.x, r.y + 0.5, r.z, 8, [this.o.color, C.woodL]); this.snd('break', 0.6); } else this.destroy([this.o.color, C.woodL, C.greyD]); }
    } else if (this.st === 3 && this.tm > this.o.loop) { r.set(this.x, this.y, this.z); this.root.visible = true; this.body.rotation.set(0, 0, 0); this.body.position.x = 0; this.box.on = true; this.root.scale.setScalar(clamp((this.tm - this.o.loop) / 0.2, 0.1, 1)); if (this.tm > this.o.loop + 0.2) this.go(0); }
  }
}
export interface RocketOpt { dir: Dir; reach?: number; kind?: 'office' | 'stool' | 'chair' | 'night'; color?: number; speed?: number; tele?: number; loop?: number; wide?: number; trig?: Rect | null; /** rivolta al contrario (per esempio verso il tavolo) */ back?: boolean }

/** 3. Lampada cecchino: mira tratteggiata, blocco 0.3 s, lampadina esplosiva. */
export class Lamp extends Trap {
  name = 'Lampada MIRÅ'; head = new THREE.Group(); private line: DashLine; private a = 0; private shot: THREE.Mesh; private sx = 0; private sz = 0; private flying = false; private o: Required<LampOpt>;
  constructor(x: number, y: number, z: number, o: LampOpt = {}) {
    super(x, y, z); this.o = { reach: 11, aim: 1.0, rest: 0.7, color: C.red, face: 'S', rect: null, base: true, ...o } as Required<LampOpt>; this.smash = true;
    if (this.o.base) this.root.add(m(F.lampBase(C.black))); this.head.position.y = 1.55; this.head.add(m(F.lampHead(this.o.color))); this.root.add(this.head); this.line = new DashLine(this.root); this.line.m.position.y = 0.08;
    this.shot = m(new Shape().ball(0.17, C.glow, 0, 0, 0, { g: 1, seg: 8 }).cyl(0.09, 0.09, 0.14, C.metal, 0, 0, -0.18, { rx: Math.PI / 2, seg: 8 }).build()); this.shot.visible = false; this.root.add(this.shot); this.solid(x - 0.25, z - 0.25, x + 0.25, z + 0.25, y, y + 1.6);
  }
  reset() { super.reset(); this.a = dirAng(this.o.face); this.head.rotation.y = this.a; this.line.set(false); this.flying = false; this.shot.visible = false; this.head.scale.setScalar(1); }
  private los() { const p = G.player.pos, dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); if (this.o.rect && !inRect(p.x, p.z, this.o.rect)) return false; return d < this.o.reach && Math.abs(p.y - this.y) < 1.6 && G.player.state === 'alive' && !G.player.disguise && !G.player.sheltered && G.level.ray(this.x, this.z, dx / d, dz / d, d - 0.4, this.y + 0.7, this) >= d - 0.6; }
  protected run(dt: number) {
    const p = G.player.pos;
    if (this.flying) {
      const s = this.shot.position, dx = Math.sin(this.a), dz = Math.cos(this.a); this.sx += dx * 21 * dt; this.sz += dz * 21 * dt; s.set(this.sx - this.x, 0.8, this.sz - this.z); G.fx.spark(this.sx, this.y + 0.8, this.sz, 1);
      if (G.player.circle(this.sx, this.sz, 0.22, this.y + 0.4, this.y + 1.2)) { this.kill('burn', dx, dz); this.pop(); } else if (G.level.blocked(this.sx, this.sz, this.y, 0.05, 0.7, this) || Math.hypot(this.sx - this.x, this.sz - this.z) > 22) this.pop();
    }
    if (this.st === 0) { this.line.set(false); this.head.rotation.z = Math.sin(this.tm * 1.5) * 0.04; if (this.tm > this.o.rest && this.los()) { this.go(1); this.snd('aim'); } }
    else if (this.st === 1) {
      const t = Math.atan2(p.x - this.x, p.z - this.z); this.a += angDiff(this.a, t) * (1 - Math.exp(-9 * dt)); this.head.rotation.y = this.a; const len = G.level.ray(this.x, this.z, Math.sin(this.a), Math.cos(this.a), 16, this.y + 0.7, this); this.line.m.rotation.y = this.a; this.line.set(true, len);
      if (!this.los() && this.tm > 0.3) this.go(0); else if (this.tm > this.o.aim * (0.5 + this.j * 0.8)) { this.j = Math.random(); this.go(2); this.snd('lock'); }
    } else if (this.st === 2) { this.line.m.visible = Math.sin(this.tm * 70) > -0.4; const len = G.level.ray(this.x, this.z, Math.sin(this.a), Math.cos(this.a), 16, this.y + 0.7, this); this.line.set(this.line.m.visible, len, true); this.head.scale.setScalar(1 + this.tm * 0.6); if (this.tm > 0.2) { this.line.set(false); this.head.scale.setScalar(1); this.flying = true; this.shot.visible = true; this.shot.rotation.y = this.a; this.sx = this.x + Math.sin(this.a) * 0.6; this.sz = this.z + Math.cos(this.a) * 0.6; this.snd('shot'); this.go(3); } }
    else if (this.st === 3) { this.head.position.z = -0.2 * Math.max(0, 1 - this.tm * 5); if (this.tm > 0.25) this.go(0); }
  }
  private pop() { this.flying = false; this.shot.visible = false; G.fx.spark(this.sx, this.y + 0.8, this.sz, 10); this.snd('glass'); }
}
export interface LampOpt { reach?: number; aim?: number; rest?: number; color?: number; face?: Dir; rect?: Rect | null; base?: boolean }

/** 4. Tavolini-pressa: si chiudono in sincronia attraverso la corsia. */
export class Press extends Trap {
  name = 'Tavolino SKIAFF'; private A: THREE.Mesh; private B: THREE.Mesh; private sa: Solid; private sb: Solid; private o: Required<PressOpt>; private closing = false; private last = 0;
  constructor(x: number, y: number, z: number, o: PressOpt) {
    super(x, y, z); this.o = { gap: 3, w: 1.2, d: 0.9, period: 1.9, phase: 0, color: C.woodL, kind: 'table', ...o } as Required<PressOpt>; const q = this.o;
    const g = q.kind === 'night' ? F.nightstand(C.white, q.color) : q.kind === 'counter' ? F.counter(q.w, q.color) : F.coffeeTable(q.w, q.d, q.color); if (q.kind === 'counter') this.name = 'Bancone STRITTOL';
    this.A = m(g); this.B = m(g); if (q.axis === 'z') { this.A.rotation.y = 0; this.B.rotation.y = Math.PI; } else { this.A.rotation.y = Math.PI / 2; this.B.rotation.y = -Math.PI / 2; } this.root.add(this.A, this.B); this.sa = this.solid(9e5, 9e5, 9e5, 9e5, y, y + 0.9); this.sb = this.solid(9e5, 9e5, 9e5, 9e5, y, y + 0.9);
  }
  /** semi-distanza tra i due tavolini in funzione del ciclo */
  private half(t: number) { const { gap, period } = this.o, open = gap / 2, hd = this.o.d / 2 + 0.02, u = ((t % period) + period) % period; const c = 0.13, hold = 0.32, op = 0.5, wait = period - c - hold - op; this.closing = false; if (u < wait) return open + (u > wait - 0.28 ? Math.sin(u * 95) * 0.045 : 0); if (u < wait + c) { this.closing = true; return lerp(open, hd, (u - wait) / c); } if (u < wait + c + hold) return hd; return lerp(hd, open, smooth((u - wait - c - hold) / op)); }
  protected run() {
    const q = this.o, h = this.half(G.level.time + q.phase), ax = q.axis === 'z', p = G.player; const ex = ax ? q.w / 2 : q.d / 2, ez = ax ? q.d / 2 : q.w / 2; if (h <= q.d / 2 + 0.03 && this.last > q.d / 2 + 0.03) { this.snd('clack'); G.fx.spark(this.x, this.y + 0.6, this.z, 3, 0xffffff); }
    this.last = h; const xa = ax ? 0 : -h, za = ax ? -h : 0; this.A.position.set(xa, 0, za); this.B.position.set(-xa, 0, -za);
    const s = (S: Solid, x: number, z: number) => { S.x0 = x - ex; S.x1 = x + ex; S.z0 = z - ez; S.z1 = z + ez; }; s(this.sa, this.x + xa, this.z + za); s(this.sb, this.x - xa, this.z - za);
    const inside = p.box([this.x - (ax ? ex : h), this.z - (ax ? h : ez), this.x + (ax ? ex : h), this.z + (ax ? h : ez)], this.y, this.y + 0.75);
    if (inside && (this.closing || h < q.d / 2 + 0.12)) this.kill('squash');
  }
}
export interface PressOpt { axis: 'x' | 'z'; gap?: number; w?: number; d?: number; period?: number; phase?: number; color?: number; kind?: 'table' | 'night' | 'counter' }

/** 5. Divano-tagliola: invitante finché non spalanca la bocca. */
export class Sofa extends Trap {
  name = 'Divano GNAM'; private jaw = new THREE.Group(); private body = new THREE.Group(); private d: [number, number]; private box: Solid; private o: Required<SofaOpt>;
  constructor(x: number, y: number, z: number, o: SofaOpt) {
    super(x, y, z); this.o = { color: C.teal, w: 2.4, lunge: 2.3, reach: 2.7, rest: 0.9, ...o } as Required<SofaOpt>; this.d = DV[o.dir]; const q = this.o; this.jaw.add(m(F.sofaTop(q.color, q.w))); this.jaw.position.set(0, 0.48, -0.42); this.body.add(m(F.sofaBase(q.color, q.w)), this.jaw); for (const s of [-1, 1]) { const e = m(new Shape().ball(0.15, C.white, 0, 0, 0, { g: 0.4, seg: 10 }).ball(0.075, C.black, 0, 0, 0.11, { seg: 8 }).build(), s * 0.42, 0.62, 0.13); this.jaw.add(e); e.visible = false; e.name = 'eye'; } this.root.add(this.body); this.root.rotation.y = dirAng(o.dir);
    const a = this.d[0] !== 0, w = q.w / 2 + 0.05; this.box = this.solid(x - (a ? 0.5 : w), z - (a ? w : 0.5), x + (a ? 0.5 : w), z + (a ? w : 0.5), y, y + 0.9);
  }
  get hx() { return this.x + this.d[0] * this.body.position.z; } get hz() { return this.z + this.d[1] * this.body.position.z; }
  reset() { super.reset(); this.body.position.z = 0; this.jaw.rotation.x = 0; this.eyes(false); }
  private eyes(v: boolean) { this.jaw.children.forEach((c) => { if (c.name === 'eye') c.visible = v; }); }
  protected run() {
    const p = G.player.pos, q = this.o, [dx, dz] = this.d, rx = p.x - this.x, rz = p.z - this.z, u = rx * dx + rz * dz, v = Math.abs(rx * dz - rz * dx), b = this.body.position, move = (z: number) => { b.z = z; const a = dx !== 0, w = q.w / 2 + 0.05, X = this.x + dx * z, Z = this.z + dz * z; Object.assign(this.box, { x0: X - (a ? 0.5 : w), x1: X + (a ? 0.5 : w), z0: Z - (a ? w : 0.5), z1: Z + (a ? w : 0.5) }); };
    if (this.st === 0) { if (this.tm > 0.2 && G.player.state === 'alive' && !G.player.disguise && u > 0 && u < q.reach && v < q.w / 2 + 0.35 && Math.abs(p.y - this.y) < 1) { this.go(1); this.eyes(true); this.snd('growl'); } }
    else if (this.st === 1) { this.jaw.rotation.x = -1.05 * smooth(this.tm / 0.2); if (this.tm > 0.24) { this.go(2); this.snd('zoom'); } }
    else if (this.st === 2) { const k = clamp(this.tm / 0.15, 0, 1); move(q.lunge * k); this.jaw.rotation.x = -1.05 * (1 - Math.max(0, k * 2 - 1)); if (u > b.z - 0.3 && u < b.z + 0.95 && v < q.w / 2 && p.y < this.y + 0.9) { if (this.j < 0.35 && G.player.state === 'alive') { G.player.blame(this).shove(dx * 12 + rand(-2, 2), dz * 12 + rand(-2, 2), 6.5, 0.6); this.snd('pop'); G.hud.say('Sputato. Nemmeno il divano la vuole.', 1.8); } else this.kill('grab', -dx, -dz); } if (k >= 1) { this.go(3); this.snd('snap'); G.cam.shake(0.2); } }
    else if (this.st === 3) { if (this.tm > 0.35) this.go(4); }
    else { const k = clamp(this.tm / q.rest, 0, 1); move(q.lunge * (1 - smooth(k))); this.eyes(k < 0.6); if (k >= 1) this.go(0); }
  }
}
export interface SofaOpt { dir: Dir; color?: number; w?: number; lunge?: number; reach?: number; rest?: number }

/** 6. Tappeto arrotolato (o mattarello) che rotola giù e schiaccia tutto. */
export class Roll extends Trap {
  name = 'Tappeto RØTOL'; private r: THREE.Group; private body: THREE.Mesh; private d: [number, number]; private vy = 0; private v = 0; private o: Required<RollOpt>; private box: Solid | null = null;
  constructor(x: number, y: number, z: number, o: RollOpt) {
    super(x, y, z); this.o = { r: 0.8, len: 4, dist: 16, speed: 8.5, trig: null, loop: 0, first: 0, color: C.red, kind: 'carpet', tele: 0.35, ...o } as Required<RollOpt>; const q = this.o; this.d = DV[o.dir]; if (q.kind === 'pin') this.name = 'Mattarello SPIÅN'; if (q.kind === 'log') this.name = 'Rotolone GIGANTE';
    this.r = new THREE.Group(); this.body = m(q.kind === 'pin' ? F.rollPin(q.len, q.r) : F.roll(q.r, q.len, q.color)); this.body.rotation.z = Math.PI / 2; this.r.add(this.body); this.r.position.y = q.r; this.root.add(this.r); this.root.rotation.y = dirAng(o.dir);
    if (!q.loop) { const a = this.d[0] !== 0; this.box = this.solid(x - (a ? q.r : q.len / 2), z - (a ? q.len / 2 : q.r), x + (a ? q.r : q.len / 2), z + (a ? q.len / 2 : q.r), y, y + q.r * 2); }
  }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.vy = this.v = 0; this.r.rotation.x = 0; if (this.o.loop) { this.tm = this.o.loop - this.o.first; this.root.visible = false; } }
  start() { if (this.st === 0) this.go(1); }
  /** Passargli accanto basta: anche quello che in questa vita faceva l'innocente si offende e parte. */
  tick(dt: number) { const p = G.player, a = this.d[0] !== 0; if (this.st === 0 && !this.dead && !this.o.loop && p.state === 'alive' && !p.sheltered && !p.disguise && Math.abs(p.pos.y - this.y) < 1.4) { const u = Math.abs(a ? p.pos.x - this.x : p.pos.z - this.z), v = Math.abs(a ? p.pos.z - this.z : p.pos.x - this.x); if (u < this.o.r + 1.7 && v < this.o.len / 2 + 0.9) { this.evil = true; this.go(1); this.snd('growl', 0.6); } } super.tick(dt); }
  protected run(dt: number) {
    const q = this.o, p = G.player.pos, r = this.root.position, [dx, dz] = this.d;
    if (this.st === 0) { if (q.loop) { this.root.visible = false; if (this.tm >= q.loop) { r.set(this.x, this.y, this.z); this.vy = 0; this.root.visible = true; this.v = q.speed * 0.5; this.go(2); this.snd('rumble'); } } else if (q.trig && G.player.state === 'alive' && inRect(p.x, p.z, q.trig)) this.go(1); }
    else if (this.st === 1) { this.r.rotation.x = Math.sin(this.tm * 50) * 0.05; if (this.tm > Math.max(q.tele, 0.32)) { this.go(2); if (this.box) this.box.on = false; this.snd('rumble'); } }
    else {
      this.v = Math.min(q.speed, this.v + 14 * dt); r.x += dx * this.v * dt; r.z += dz * this.v * dt; this.r.rotation.x += (this.v / q.r) * dt; const f = G.level.floorAt(r.x, r.z, r.y + 0.3); if (f < r.y - 0.02) { this.vy -= 24 * dt; r.y = Math.max(f, r.y + this.vy * dt); if (r.y === f && this.vy < -4) { this.snd('thud'); if (this.near(10)) G.cam.shake(0.2); this.vy = 0; } } else { r.y = f; this.vy = 0; }
      if (G.player.obb(r.x, r.z, q.len / 2 - 0.05, q.r * 0.72, dirAng(q.dir), r.y, r.y + q.r * 1.55)) this.kill('squash', dx, dz);
      const tr = Math.hypot(r.x - this.x, r.z - this.z); if (tr > q.dist || r.y < this.y - 14) { G.fx.dust(r.x, r.y + 0.5, r.z, 12); this.snd('slam'); if (q.loop) { this.root.visible = false; this.st = 0; this.tm = tr / q.speed; if (this.tm > q.loop) this.tm = q.loop; } else { this.dead = true; this.hidden = true; this.root.visible = false; } }
    }
  }
}
export interface RollOpt { dir: Dir; r?: number; len?: number; dist?: number; speed?: number; trig?: Rect | null; loop?: number; first?: number; color?: number; kind?: 'carpet' | 'pin' | 'log'; tele?: number }

/** 7a. Ombrellone-lancia: si richiude, prende la mira e infilza. */
export class Lance extends Trap {
  name = 'Ombrellone INFILZ'; private op: THREE.Mesh; private cl: THREE.Mesh; private d: [number, number]; private o: Required<LanceOpt>; private box: Solid;
  constructor(x: number, y: number, z: number, o: LanceOpt) { super(x, y, z); this.o = { reach: 13, color: C.red, wide: 0.7, loop: 0, speed: 21, ...o } as Required<LanceOpt>; this.d = DV[o.dir]; this.op = m(F.umbrella(this.o.color, C.white, true)); this.cl = m(F.umbrella(this.o.color, C.white, false), 0, 0.75, 0); this.root.add(this.op, this.cl); this.cl.rotation.y = dirAng(o.dir); this.smash = true; this.box = this.solid(x - 0.25, z - 0.25, x + 0.25, z + 0.25, y, y + 2); }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.op.visible = true; this.cl.visible = false; this.op.scale.setScalar(1); this.cl.position.set(0, 0.75, 0); }
  protected run(dt: number) {
    const p = G.player.pos, r = this.root.position, [dx, dz] = this.d, a = (p.x - this.x) * dx + (p.z - this.z) * dz, b = Math.abs((p.x - this.x) * dz - (p.z - this.z) * dx);
    if (this.st === 0) { this.op.rotation.y += dt * 0.3; if (G.player.state === 'alive' && a > 0.3 && a < this.o.reach && b < this.o.wide && Math.abs(p.y - this.y) < 1.4) { this.go(1); this.snd('fwip'); } }
    else if (this.st === 1) { const k = clamp(this.tm / 0.14, 0, 1); this.op.scale.set(1 - k * 0.85, 1, 1 - k * 0.85); if (k >= 1) { this.op.visible = false; this.cl.visible = true; this.cl.position.x = Math.sin(this.tm * 80) * 0.04 - dx * 0.3; this.cl.position.z = -dz * 0.3; } if (this.tm > 0.2 + this.j * 0.3) { this.go(2); this.box.on = false; this.snd('zoom'); } }
    else if (this.st === 2) { r.x += dx * this.o.speed * dt; r.z += dz * this.o.speed * dt; if (G.player.obb(r.x, r.z, 0.2, 0.95, dirAng(this.o.dir), this.y + 0.3, this.y + 1.1)) this.kill('launch', dx, dz); if (G.level.blocked(r.x + dx * 0.9, r.z + dz * 0.9, this.y, 0.05, 0.7, this) || Math.hypot(r.x - this.x, r.z - this.z) > this.o.reach + 5) { this.go(3); this.snd('stick'); G.fx.dust(r.x + dx, this.y + 0.8, r.z + dz, 5); } }
    else { this.cl.rotation.x = Math.sin(this.tm * 50) * 0.12 * Math.max(0, 1 - this.tm * 2); if (this.o.loop && this.tm > this.o.loop) { this.reset(); this.root.visible = true; G.fx.dust(this.x, this.y + 1.5, this.z, 6); } else if (!this.o.loop && this.tm > 0.6) this.st = 4; }
  }
}
export interface LanceOpt { dir: Dir; reach?: number; color?: number; wide?: number; loop?: number; speed?: number }

/** 7b. Sdraio a forbice: aperta è un tappetino, chiusa è una tagliola. */
export class Snap extends Trap {
  name = 'Sdraio TAGLJOLA'; private a = new THREE.Group(); private b = new THREE.Group(); private o: Required<SnapOpt>;
  constructor(x: number, y: number, z: number, o: SnapOpt = {}) { super(x, y, z); this.o = { axis: 'x', delay: 0.3, color: C.orange, auto: 0, phase: 0, ...o } as Required<SnapOpt>; this.a.add(m(F.deckHalf(this.o.color))); this.b.add(m(F.deckHalf(this.o.color))); this.root.add(this.a, this.b); this.root.rotation.y = this.o.axis === 'x' ? Math.PI / 2 : 0; this.smash = true; this.a.position.y = this.b.position.y = 0.12; }
  private pose(k: number) { this.a.rotation.x = (Math.PI / 2 - 0.02) * (1 - k); this.b.rotation.x = -(Math.PI / 2 - 0.02) * (1 - k); }
  reset() { super.reset(); this.pose(0); this.root.position.x = this.x; }
  protected run() {
    const p = G.player, ax = this.o.axis === 'x', r: Rect = ax ? [this.x - 1.15, this.z - 0.45, this.x + 1.15, this.z + 0.45] : [this.x - 0.45, this.z - 1.15, this.x + 0.45, this.z + 1.15];
    if (this.st === 0) { const auto = this.o.auto && (G.level.time + this.o.phase) % this.o.auto < 0.05; if (auto || (p.state === 'alive' && p.box(r, this.y, this.y + 0.35))) { this.go(1); this.snd('creak'); } }
    else if (this.st === 1) { this.pose(0.05 + Math.sin(this.tm * 70) * 0.03); if (this.tm > this.o.delay) this.go(2); }
    else if (this.st === 2) { const k = clamp(this.tm / 0.09, 0, 1); this.pose(k * 0.97); if (p.box(r, this.y, this.y + 1.0)) this.kill('squash'); if (k >= 1) { this.go(3); this.snd('snap'); } }
    else if (this.st === 3) { if (this.tm > 0.6) this.go(4); } else { const k = clamp(this.tm / 0.5, 0, 1); this.pose(0.97 * (1 - smooth(k))); if (k >= 1) this.go(0); }
  }
}
export interface SnapOpt { axis?: 'x' | 'z'; delay?: number; color?: number; auto?: number; phase?: number }

/** 8. Palma finta: noci di cocco in parabola con ombra sul punto d'impatto. */
export class Palm extends Trap {
  name = 'Palma BONK'; private top: THREE.Mesh; private nuts: { m: THREE.Mesh; t: number; on: boolean; x: number; z: number; y: number; mk: Marker }[] = []; private o: Required<PalmOpt>; private cd = 0;
  constructor(x: number, y: number, z: number, o: PalmOpt = {}) {
    super(x, y, z); this.o = { reach: 10, period: 1.35, fly: 0.95, h: 2.6, rect: null, pot: false, lead: 0.55, ...o } as Required<PalmOpt>; this.root.add(m(F.palmTrunk(this.o.h))); this.top = m(F.palmTop(), 0.08, this.o.h + 0.36, 0); this.root.add(this.top); this.solid(x - 0.55, z - 0.55, x + 0.55, z + 0.55, y, y + 2.5);
    for (let i = 0; i < 3; i++) { const n = m(F.coconut()); n.visible = false; const g = new THREE.Group(); this.root.add(g, n); this.nuts.push({ m: n, t: 0, on: false, x: 0, z: 0, y: 0, mk: new Marker(g) }); }
  }
  reset() { super.reset(); this.cd = 0.4; for (const n of this.nuts) { n.on = false; n.m.visible = false; n.mk.off(); } }
  protected run(dt: number) {
    const p = G.player, d = Math.hypot(p.pos.x - this.x, p.pos.z - this.z), see = p.state === 'alive' && !p.disguise && !p.sheltered && Math.abs(p.pos.y - this.y) < 2.5 && (this.o.rect ? inRect(p.pos.x, p.pos.z, this.o.rect) : d < this.o.reach); this.cd -= dt;
    const w = this.cd < 0.35 && see ? Math.sin(this.cd * 60) * 0.14 : Math.sin(this.tm * 1.3) * 0.03; this.top.rotation.z = w; this.top.rotation.x = w * 0.6;
    if (see && this.cd <= 0) { const n = this.nuts.find((k) => !k.on); if (n) { this.cd = this.o.period; n.on = true; n.t = 0; n.x = p.pos.x + p.vel.x * this.o.lead; n.z = p.pos.z + p.vel.z * this.o.lead; n.y = Math.max(G.level.floorAt(n.x, n.z, p.pos.y + 0.6), p.pos.y - 0.5); n.m.visible = true; this.snd('throw'); } } else if (!see) this.cd = Math.max(this.cd, 0.45);
    for (const n of this.nuts) if (n.on) { n.t += dt; const k = n.t / this.o.fly, y0 = this.o.h + 0.4, x = lerp(this.x, n.x, k), z = lerp(this.z, n.z, k), y = lerp(this.y + y0, n.y + 0.2, k) + Math.sin(k * Math.PI) * 2.4; n.m.position.set(x - this.x, y - this.y, z - this.z); n.m.rotation.x += dt * 9; n.mk.set(n.x - this.x, n.y - this.y, n.z - this.z, 0.72, clamp(k * 1.1, 0.1, 1)); if (k >= 1) { n.on = false; n.m.visible = false; n.mk.off(); if (p.circle(n.x, n.z, 0.62, n.y - 0.2, n.y + 1.4)) this.kill('squash'); G.fx.bits(n.x, n.y + 0.2, n.z, [0x7a4b28, C.white], 7, 0.14); this.snd('bonk'); } }
  }
}
export interface PalmOpt { reach?: number; period?: number; fly?: number; h?: number; rect?: Rect | null; lead?: number }

/** 9. Pistone a parete: pensili con pugno a molla, forni, cassetti. */
export class Popper extends Trap {
  poke = true; name = 'Pensile CAZZOTT'; private arm: THREE.Mesh; private d: [number, number]; private o: Required<PopperOpt>; private k = 0; private fired = false;
  constructor(x: number, y: number, z: number, o: PopperOpt) {
    super(x, y, z); this.o = { kind: 'cabinet', reach: 2.4, period: 0, phase: 0, delay: 0.22, trigR: 0.9, color: C.orange, hold: 0.25, w: 0.8, body: true, rest: 1.2, ...o } as Required<PopperOpt>; const q = this.o; this.d = DV[o.dir]; this.root.rotation.y = dirAng(o.dir);
    if (q.kind === 'drawer') { this.name = 'Cassettiera RATATAT'; q.w = 1.25; } if (q.kind === 'oven') this.name = 'Forno SKOTT';
    if (q.body) this.root.add(m(q.kind === 'cabinet' ? F.cabinet(q.color) : q.kind === 'oven' ? F.oven() : F.dresser(1.5, 1.2, 3))); this.arm = m(q.kind === 'drawer' ? F.drawer(1.25, 0.5, 0.9, q.color) : F.cabinetFist(q.reach)); this.root.add(this.arm); if (q.kind === 'oven') this.arm.visible = false; if (q.body) { const a = this.d[0] !== 0; this.solid(x - (a ? 0.4 : 0.72), z - (a ? 0.72 : 0.4), x + (a ? 0.4 : 0.72), z + (a ? 0.72 : 0.4), y, y + 1.2); }
  }
  reset() { super.reset(); this.k = 0; this.fired = false; this.pose(); }
  private pose() { const q = this.o; if (q.kind === 'drawer') this.arm.position.set(0, 0.32, 0.02 + this.k * q.reach); else if (q.kind === 'cabinet') this.arm.position.set(0, 0.12, -q.reach / 2 + 0.05 + this.k * q.reach); this.arm.visible = q.kind !== 'oven' && (q.kind === 'drawer' || this.k > 0.02); }
  protected run(dt: number) {
    const q = this.o, p = G.player, [dx, dz] = this.d, rx = p.pos.x - this.x, rz = p.pos.z - this.z, u = rx * dx + rz * dz, v = Math.abs(rx * dz - rz * dx);
    if (this.st === 0) { const go = q.period ? ((G.level.time + q.phase) % q.period) < dt * 1.5 : p.state === 'alive' && u > 0 && u < q.reach + 0.6 && v < q.trigR && Math.abs(p.pos.y - this.y) < 1.3; if (go && this.tm > (this.fired && !q.period ? q.rest : 0.1)) { this.fired = true; this.go(1); } }
    else if (this.st === 1) { this.arm.position.x = Math.sin(this.tm * 80) * 0.05; if (q.kind === 'oven') G.fx.flame(this.x + dx * 0.6, this.y + 0.5, this.z + dz * 0.6, 1, 0.12); if (this.tm > q.delay * (0.4 + this.j)) { this.j = Math.random(); this.go(2); this.arm.position.x = 0; this.snd(q.kind === 'oven' ? 'flame' : 'punch'); } }
    else if (this.st === 2) { this.k = clamp(this.tm / 0.09, 0, 1); if (this.tm > 0.09 + q.hold) this.go(3); } else { this.k = 1 - smooth(this.tm / 0.4); if (this.tm > 0.4) { this.k = 0; this.go(0); } }
    this.pose(); if (q.kind === 'oven' && this.st === 2) for (let i = 0; i < 3; i++) { const f = rand(0.5, q.reach + 0.4); G.fx.flame(this.x + dx * f, this.y + 0.5, this.z + dz * f, 1, 0.3); }
    if ((this.st === 2 || (this.st === 3 && this.tm < 0.06)) && u > 0.3 && u < 0.45 + this.k * q.reach && v < q.w / 2 + 0.1 && p.inY(this.y, this.y + 0.95)) this.kill(q.kind === 'oven' ? 'burn' : 'launch', dx, dz);
  }
}
export interface PopperOpt { dir: Dir; kind?: 'cabinet' | 'drawer' | 'oven'; reach?: number; period?: number; phase?: number; delay?: number; trigR?: number; color?: number; hold?: number; w?: number; body?: boolean; /** pausa per ricaricare la molla dopo un pugno */ rest?: number }

/** 10. Pouf rimbalzante: salta fra punti prefissati, prevedibile ma caotico. */
export class Pouf extends Trap {
  name = 'Pouf BOING'; private b: THREE.Mesh; private o: Required<PoufOpt>;
  constructor(private pts: [number, number, number][], o: PoufOpt = {}) { super(pts[0][0], pts[0][1], pts[0][2]); this.o = { r: 0.7, T: 0.85, H: 2.1, phase: 0, color: C.orange, kind: 'pouf', pingpong: false, ...o } as Required<PoufOpt>; if (this.o.kind === 'ball') this.name = 'Pallone BØING'; this.b = m(this.o.kind === 'ball' ? F.beachBall(this.o.r) : F.pouf(this.o.r, this.o.color)); this.root.add(this.b); this.root.position.set(0, 0, 0); this.range = 34; }
  get hx() { return this.b.position.x; } get hy() { return this.b.position.y; } get hz() { return this.b.position.z; }
  private A = [0, 0, 0]; private B2 = [0, 0, 0]; private k = 0; private T = 1; private H = 1; private i = 0;
  reset() { super.reset(); this.i = (Math.random() * this.pts.length) | 0; this.A = [...this.pts[this.i]]; this.next(); this.k = Math.random(); }
  /** Prossimo rimbalzo: a caso fra i punti, con altezza e durata sempre diverse; a volte punta proprio te. */
  private next() {
    const q = this.o, n = this.pts.length, p = G.player.pos; let b = [...this.pts[(this.i = Math.random() < 0.5 ? (this.i + 1) % n : (Math.random() * n) | 0)]]; if (Math.random() < 0.3 && G.player.state === 'alive' && !G.player.sheltered && Math.hypot(p.x - this.A[0], p.z - this.A[2]) < 5.5 && Math.abs(p.y - this.A[1]) < 1.4) b = [p.x + G.player.vel.x * 0.4, this.A[1], p.z + G.player.vel.z * 0.4]; else { b[0] += rand(-0.7, 0.7); b[2] += rand(-0.7, 0.7); }
    const d = Math.hypot(b[0] - this.A[0], b[2] - this.A[2]), c = Math.min(1, 6.5 / (d || 1)); b[0] = this.A[0] + (b[0] - this.A[0]) * c; b[2] = this.A[2] + (b[2] - this.A[2]) * c; if (G.level.floorAt(b[0], b[2], this.A[1] + 0.6) < this.A[1] - 0.6) b = [...this.pts[this.i]]; this.B2 = b; this.T = q.T * rand(0.6, 1.35); this.H = q.H * rand(0.35, 1.5); this.k = 0;
  }
  protected run(dt: number) {
    const q = this.o, a = this.A, b = this.B2; this.k += dt / this.T; const k = Math.min(1, this.k), x = lerp(a[0], b[0], k), z = lerp(a[2], b[2], k), y = lerp(a[1], b[1], k) + 4 * this.H * k * (1 - k), sq = Math.max(0, 1 - Math.min(k, 1 - k) * 9) * 0.32; this.b.position.set(x, y + q.r * 0.86 * (1 - sq), z); this.b.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); this.b.rotation.x += 0.04;
    if (this.k >= 1) { this.A = [...b]; this.next(); const d = Math.hypot(b[0] - G.player.pos.x, b[2] - G.player.pos.z); if (d < 16) G.audio.sfx('boing', clamp(1 - d / 17, 0.1, 0.8)); }
    if (G.player.circle(x, z, q.r * 0.72, y, y + q.r * 1.7)) this.kill('squash');
  }
}
export interface PoufOpt { r?: number; T?: number; H?: number; phase?: number; color?: number; kind?: 'pouf' | 'ball'; pingpong?: boolean }

/** 11a. Appendiabiti tentacolare: allunga le braccia nella nebbia. */
export class Arms extends Trap {
  name = 'Appendiabiti ABBRACCJO'; private arms: { g: THREE.Group; arm: THREE.Mesh; hand: THREE.Mesh }[] = []; private body: THREE.Mesh; private a = 0; private len = 0; private tx = 0; private tz = 0; private o: Required<ArmsOpt>;
  constructor(x: number, y: number, z: number, o: ArmsOpt = {}) { super(x, y, z); this.o = { reach: 3.4, tele: 0.45, rest: 0.8, ...o } as Required<ArmsOpt>; this.body = m(F.coatRack()); this.root.add(this.body); this.smash = true; this.solid(x - 0.25, z - 0.25, x + 0.25, z + 0.25, y, y + 1.8); for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(0, 1.05, 0); const arm = m(F.mannArm(), s * 0.24, 0, 0), hand = m(F.mannHand(), s * 0.24, 0, 0); g.add(arm, hand); this.root.add(g); this.arms.push({ g, arm, hand }); } }
  reset() { super.reset(); this.len = 0.35; this.a = 0; this.pose(); }
  private pose() { for (const [i, r] of this.arms.entries()) { r.g.rotation.y = this.a; r.g.rotation.x = Math.min(0.28, 0.9 / Math.max(this.len, 1)) * (this.len > 0.6 ? 1 : -1.6); r.arm.scale.z = this.len; r.hand.position.z = this.len; r.hand.rotation.z = (i ? -1 : 1) * 0.5; } this.body.rotation.y = this.a; }
  protected run(dt: number) {
    const p = G.player, q = this.o;
    if (this.st === 0) { this.len = damp(this.len, 0.35, 8, dt); this.a += dt * 0.25; if (this.tm > 0.15 && this.near(q.reach) && !p.disguise) { this.go(1); this.snd('ghost'); } }
    else if (this.st === 1) { const t = Math.atan2(p.pos.x - this.x, p.pos.z - this.z); if (this.tm < q.tele - 0.17) this.a += angDiff(this.a, t) * (1 - Math.exp(-16 * dt)); this.len = 0.35 + this.tm * 0.7 + Math.sin(this.tm * 50) * 0.04; if (this.tm > q.tele) { this.tx = Math.sin(this.a); this.tz = Math.cos(this.a); this.go(2); this.snd('whip'); } }
    else if (this.st === 2) { const k = clamp(this.tm / 0.11, 0, 1), L = q.reach + 0.6; this.len = lerp(0.6, L, k); if (p.seg(this.x, this.z, this.x + this.tx * (this.len + 0.35), this.z + this.tz * (this.len + 0.35), 0.34, this.y, this.y + 1.3)) this.kill('grab', -this.tx, -this.tz); if (this.tm > 0.3) this.go(3); }
    else { this.len = damp(this.len, 0.35, 5, dt); if (this.tm > q.rest) this.go(0); }
    this.pose();
  }
}
export interface ArmsOpt { reach?: number; tele?: number; rest?: number }

/** 11b. Lampada-teschio / raggi: fasci tratteggiati che diventano mortali quando si accendono. */
const BEAM = new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.9, depthWrite: false });
const BEAM_R = new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.92, depthWrite: false });
export class Laser extends Trap {
  name = 'Lampada TESKJO'; private line: DashLine; private beam: THREE.Mesh; private o: Required<LaserOpt>; private hot = false; private bg = new THREE.BoxGeometry(0.16, 0.1, 1).translate(0, 0, 0.5);
  constructor(x: number, y: number, z: number, o: LaserOpt) { super(x, y, z); this.o = { sweep: 0, spin: 0, len: 9, period: 2.4, on: 1, phase: 0, body: true, color: 'g', cut: true, sp: 1, ...o } as Required<LaserOpt>; if (this.o.body) { this.root.add(m(F.skullLamp())); this.solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, y, y + 1.5); } this.line = new DashLine(this.root); this.line.m.position.y = 0.09; this.beam = new THREE.Mesh(this.bg, this.o.color === 'g' ? BEAM : BEAM_R); this.beam.position.y = 0.75; this.root.add(this.beam); }
  dispose() { this.bg.dispose(); }
  protected run() {
    const q = this.o, t = G.level.time + q.phase, u = ((t % q.period) + q.period) % q.period, on = u > q.period - q.on, a = q.a + (q.sweep ? Math.sin((t * TAU * q.sp) / (q.period * 2)) * q.sweep : 0) + q.spin * t, dx = Math.sin(a), dz = Math.cos(a), L = q.cut ? G.level.ray(this.x, this.z, dx, dz, q.len, this.y + 0.7, this) : q.len;
    this.line.m.rotation.y = this.beam.rotation.y = a; this.line.set(!on, L, u > q.period - q.on - 0.4); this.beam.visible = on; this.beam.scale.set(on ? 1 + Math.sin(t * 50) * 0.2 : 1, 1, L); if (on && !this.hot) this.snd('laser', 0.6); this.hot = on;
    if (on && G.player.seg(this.x + dx * 0.3, this.z + dz * 0.3, this.x + dx * L, this.z + dz * L, 0.1, this.y + 0.3, this.y + 1.1)) this.kill('burn', dx, dz);
  }
}
export interface LaserOpt { a: number; sweep?: number; spin?: number; len?: number; period?: number; on?: number; phase?: number; body?: boolean; color?: 'g' | 'r'; cut?: boolean; sp?: number }

/** 12a. Palla di cartoni da spingere: scudo mobile, ma pesa e torna indietro. */
export class PushBall extends Trap {
  name = 'Palla di CARTONN'; parked = false; vx = 0; vz = 0; r: number; private b: THREE.Mesh; private sol0: Solid; private q = new THREE.Quaternion(); private ax = new THREE.Vector3(); private vy = 0;
  constructor(x: number, y: number, z: number, r = 1.15) { super(x, y, z); this.r = r; this.b = m(F.cardBall(r), 0, r, 0); this.root.add(this.b); this.always = true; this.sol0 = this.solid(0, 0, 0, 0, y, y + r * 2); this.sol0.tag = 'ball'; }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.vx = this.vz = this.vy = 0; this.parked = false; this.box(); }
  private box() { const p = this.root.position, k = this.r * 0.72; Object.assign(this.sol0, { x0: p.x - k, x1: p.x + k, z0: p.z - k, z1: p.z + k, y0: p.y, y1: p.y + this.r * 2 }); }
  protected run(dt: number) {
    if (this.parked) return; const p = this.root.position, P = G.player, L = G.level, sl = L.zoneAt('slope', p.x, p.z, p.y); if (sl) { this.vx += (sl.vx ?? 0) * dt; this.vz += (sl.vz ?? 0) * dt; }
    const f = Math.exp(-(sl ? 0.5 : 1.5) * dt); this.vx *= f; this.vz *= f;
    // contatto con il giocatore: spinge se è lui a muoversi, schiaccia se è la palla a corrergli incontro
    const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d, reach = this.r * 0.9 + 0.32;
    if (d < reach && Math.abs(P.pos.y - p.y) < this.r * 1.6 && P.state === 'alive') { const into = -(this.vx * nx + this.vz * nz), push = P.vel.x * nx + P.vel.z * nz; if (into > 2.7 && push < 2.5) this.kill('squash', -nx, -nz); else { const over = reach - d; if (push > 0.4) { const acc = 19 * dt; this.vx += nx * acc; this.vz += nz * acc; P.pushing = 0.1; const v = Math.hypot(this.vx, this.vz); if (v > 3.5) { this.vx *= 3.5 / v; this.vz *= 3.5 / v; } } P.pos.x -= nx * over; P.pos.z -= nz * over; } }
    p.x += this.vx * dt; p.z += this.vz * dt; const k = this.r * 0.82;
    for (let i = 0; i < 2; i++) L.near(p.x, p.z, k, (s) => { if (s.ref === this || s.y1 <= p.y + 0.52 || s.y0 > p.y + this.r * 1.6) return; const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1), ex = p.x - cx, ez = p.z - cz, e = Math.hypot(ex, ez); if (e >= k || e < 1e-5) return; if (s.ref instanceof Trap && (s.ref as Trap).ballSmash) { (s.ref as Trap).destroy(); G.cam.shake(0.25); return; } const ux = ex / e, uz = ez / e, vn = this.vx * ux + this.vz * uz; p.x += ux * (k - e); p.z += uz * (k - e); if (vn < 0) { this.vx -= ux * vn * 1.25; this.vz -= uz * vn * 1.25; if (vn < -2) this.snd('thud', 0.6); } });
    const fl = L.floorAt(p.x, p.z, p.y + 0.55, 0); if (fl < p.y - 0.02) { this.vy -= 24 * dt; p.y = Math.max(fl, p.y + this.vy * dt); if (p.y === fl) this.vy = 0; } else { p.y = damp(p.y, fl, 18, dt); this.vy = 0; } if (p.y < L.killY) { this.reset(); G.fx.card(this.x, this.y + 1, this.z, 20); }
    const v = Math.hypot(this.vx, this.vz); if (v > 0.01) { this.ax.set(this.vz / v, 0, -this.vx / v); this.q.setFromAxisAngle(this.ax, (v / this.r) * dt); this.b.quaternion.premultiply(this.q); if (Math.random() < v * dt * 1.2) this.snd('roll', 0.4); } this.box();
  }
}

/** 12b. Palla inseguitrice: percorre una linea spezzata e non perdona chi si volta. */
export class ChaseBall extends Trap {
  name = 'Palla INSEGUJT'; private b: THREE.Mesh; private i = 0; private v = 0; private q = new THREE.Quaternion(); private ax = new THREE.Vector3(); done = false; onEnd: (() => void) | null = null; onStart: (() => void) | null = null;
  constructor(private path: [number, number][], y: number, private o: { r: number; speed: number; trig: Rect; tele?: number; lag?: number }) { super(path[0][0], y, path[0][1]); this.b = m(F.cardBall(o.r), 0, o.r, 0); this.root.add(this.b); this.always = true; }
  reset() { super.reset(); this.i = 0; this.v = 0; this.done = false; this.root.position.set(this.x, this.y, this.z); }
  protected run(dt: number) {
    const p = this.root.position, P = G.player; if (this.st === 0) { if (P.state === 'alive' && inRect(P.pos.x, P.pos.z, this.o.trig)) { this.go(1); this.snd('rumble'); this.onStart?.(); G.cam.shake(0.3); } return; }
    if (this.st === 1) { this.b.position.x = Math.sin(this.tm * 60) * 0.06; if (this.tm > (this.o.tele ?? 0.7)) { this.go(2); this.b.position.x = 0; } return; } if (this.done) return;
    const t = this.path[this.i + 1]; if (!t) return; const dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz), gap = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); const want = this.o.speed * (gap > (this.o.lag ?? 9) ? 1.4 : 1); this.v = Math.min(want, this.v + 9 * dt); const s = Math.min(d, this.v * dt); p.x += (dx / (d || 1)) * s; p.z += (dz / (d || 1)) * s; const f = G.level.floorAt(p.x, p.z, p.y + 0.6, 0.5); if (f > -50) p.y = damp(p.y, f, 14, dt);
    this.ax.set(dz / (d || 1), 0, -dx / (d || 1)); this.q.setFromAxisAngle(this.ax, s / this.o.r); this.b.quaternion.premultiply(this.q); if (Math.random() < dt * 9) { G.fx.card(p.x + rand(-1, 1), p.y + 0.2, p.z, 1); G.cam.shake(0.05); } if (Math.random() < dt * 3) this.snd('rumble', 0.5);
    for (const tr of G.level.traps) if (tr !== this && tr.ballSmash && !tr.dead && Math.hypot(tr.x - p.x, tr.z - p.z) < this.o.r + 0.9) tr.destroy();
    if (P.circle(p.x, p.z, this.o.r * 0.82, p.y, p.y + this.o.r * 2)) this.kill('squash', dx, dz); if (d < 0.15) { this.i++; if (this.i >= this.path.length - 1) { this.done = true; this.snd('slam'); G.cam.shake(0.7); G.fx.card(p.x, p.y + 1.5, p.z, 40); this.hidden = true; this.root.visible = false; this.onEnd?.(); } }
  }
}

/** 14a. Pacco regalo esplosivo. */
export class Gift extends Trap {
  name = 'Pacco BUM'; private b: THREE.Mesh; private mk: Marker; private o: Required<GiftOpt>; private box: Solid;
  constructor(x: number, y: number, z: number, o: GiftOpt = {}) { super(x, y, z); this.o = { r: 1.9, fuse: 0.7, trigR: 1.5, color: C.red, color2: C.gold, k: 0.8, ...o } as Required<GiftOpt>; this.b = m(F.gift(this.o.color, this.o.color2, this.o.k)); this.root.add(this.b); this.mk = new Marker(this.root); const h = this.o.k / 2; this.box = this.solid(x - h, z - h, x + h, z + h, y, y + this.o.k); }
  reset() { super.reset(); this.b.scale.setScalar(1); this.mk.off(); }
  onHit() { if (this.st === 0) { this.go(1); return true; } return false; }
  protected run() { if (this.st === 0) { if (this.near(this.o.trigR)) { this.go(1); this.snd('fuse'); } } else { const k = this.tm / this.o.fuse; this.b.scale.setScalar(1 + k * 0.35 + Math.sin(this.tm * (30 + k * 60)) * 0.07); this.mk.set(0, 0, 0, this.o.r, k); if (Math.random() < 0.4) G.fx.spark(this.x, this.y + 0.9, this.z, 1); if (k >= 1) { this.dead = true; this.hidden = true; this.root.visible = false; this.box.on = false; if (G.player.circle(this.x, this.z, this.o.r - 0.25, this.y - 0.5, this.y + 1.7)) this.kill('stars', G.player.pos.x - this.x, G.player.pos.z - this.z); G.fx.boom(this.x, this.y + 0.5, this.z, 1.2); G.fx.confetti(this.x, this.y + 0.5, this.z, 14); this.snd('boom'); G.cam.shake(0.4); } } }
}
export interface GiftOpt { r?: number; fuse?: number; trigR?: number; color?: number; color2?: number; k?: number }

/** 14b. Bastone rotante: si salta o si passa col tempo giusto. */
export class Spinner extends Trap {
  name = 'Bastone GIRÅ'; private b: THREE.Mesh; constructor(x: number, y: number, z: number, private o: { len: number; speed: number; phase?: number; h?: number; geo?: THREE.BufferGeometry; name?: string }) { super(x, y, z); this.b = m(o.geo ?? F.candyBar(o.len), 0, o.h ?? 0.42, 0); this.root.add(this.b); if (o.name) this.name = o.name; this.solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, y, y + 0.9); }
  protected run() { const a = G.level.time * this.o.speed + (this.o.phase ?? 0), dx = Math.sin(a) * this.o.len / 2, dz = Math.cos(a) * this.o.len / 2, h = this.y + (this.o.h ?? 0.42); this.b.rotation.y = a; if (G.player.seg(this.x - dx, this.z - dz, this.x + dx, this.z + dz, 0.1, h - 0.16, h + 0.16)) this.kill('launch', G.player.pos.x - this.x, G.player.pos.z - this.z); }
}

/** 15. Lavapavimenti turbo / carrelli su rotaia: corrono avanti e indietro (o a intervalli) su una corsia. */
export class Mower extends Trap {
  name = 'Lavapavimenti LUCIDÅ'; private b: THREE.Mesh; private o: Required<MowerOpt>; private L: number; private warned = false;
  constructor(x: number, y: number, z: number, o: MowerOpt) { super(x, y, z); this.o = { speed: 7, kind: 'washer', phase: 0, wait: 0.5, oneway: 0, hw: 0.62, hd: 0.8, ...o } as Required<MowerOpt>; this.L = Math.hypot(o.tx - x, o.tz - z); if (this.o.kind === 'cart') this.name = 'Carrello DINDIN'; if (this.o.kind === 'trolley') this.name = 'Carrello KAMIKAZ'; this.b = m(this.o.kind === 'washer' ? F.washer() : this.o.kind === 'cart' ? F.cart() : F.trolley()); this.root.add(this.b); this.range = 34 + this.L / 2; }
  protected run() {
    const q = this.o, T = this.L / q.speed, r = this.root.position, ux = (q.tx - this.x) / this.L, uz = (q.tz - this.z) / this.L; let k = 0, s = 1, vis = true;
    if (q.oneway) { const u = (G.level.time + q.phase) % q.oneway; k = u / T; vis = k <= 1; k = Math.min(k, 1); if (!vis && u > q.oneway - 0.7 && !this.warned) { this.warned = true; this.snd('bell'); } if (vis) this.warned = false; } else { const C2 = 2 * (T + q.wait), u = (G.level.time + q.phase) % C2; if (u < T) k = u / T; else if (u < T + q.wait) k = 1; else if (u < 2 * T + q.wait) { k = 1 - (u - T - q.wait) / T; s = -1; } else { k = 0; s = -1; } }
    r.set(lerp(this.x, q.tx, k), this.y, lerp(this.z, q.tz, k)); const a = Math.atan2(ux * s, uz * s); this.root.rotation.y += angDiff(this.root.rotation.y, a) * 0.2; this.b.position.y = Math.abs(Math.sin(G.level.time * 22)) * 0.03; this.root.visible = vis;
    if (vis && G.player.obb(r.x, r.z, q.hw, q.hd, a, this.y, this.y + 1.1)) this.kill('launch', ux * s, uz * s);
  }
}
export interface MowerOpt { tx: number; tz: number; speed?: number; kind?: 'washer' | 'cart' | 'trolley'; phase?: number; wait?: number; oneway?: number; hw?: number; hd?: number }

/** 16. Guardia: armadio con le gambe che pattuglia; ti vede solo se non sembri un mobile. */
export class Guard extends Trap {
  name = 'Guardia ARMADJO'; private b = new THREE.Group(); private legs: THREE.Mesh[] = []; private cone: THREE.Mesh; private i = 0; private a = 0; private bang: THREE.Mesh; private cg: THREE.BufferGeometry; private o: Required<GuardOpt>;
  constructor(private pts: [number, number][], y: number, o: GuardOpt = {}) {
    super(pts[0][0], y, pts[0][1]); this.o = { speed: 2.3, see: 5.6, fov: 0.62, dash: 12, wait: 0.5, ...o } as Required<GuardOpt>; const s = new Shape(); s.box(1.0, 1.35, 0.6, 0x7a4a68, 0, 0.42, 0, { b: 0.07 }).box(1.12, 0.14, 0.72, 0x5c3550, 0, 1.75, 0).box(0.02, 1.2, 0.02, C.black, 0, 0.5, 0.31).box(0.86, 0.3, 0.05, C.navy, 0, 1.92, 0.1).cyl(0.3, 0.36, 0.2, C.navy, 0, 1.88, 0).box(0.2, 0.14, 0.03, C.gold, 0, 1.94, 0.33); for (const e of [-0.22, 0.22]) s.ball(0.15, C.white, e, 1.42, 0.3, { g: 0.7, seg: 10 }).ball(0.07, C.red, e, 1.41, 0.43, { g: 0.6, seg: 8 }); this.b.add(m(s.build()));
    for (const e of [-0.26, 0.26]) { const l = m(new Shape().cyl(0.09, 0.09, 0.4, 0x5c3550, 0, -0.4, 0, { seg: 8 }).box(0.2, 0.1, 0.32, C.black, 0, -0.44, 0.06).build(), e, 0.46, 0); this.legs.push(l); this.b.add(l); } this.root.add(this.b); this.smash = false;
    const n = 14, P: number[] = []; for (let k = 0; k < n; k++) { const a0 = lerp(-this.o.fov, this.o.fov, k / n), a1 = lerp(-this.o.fov, this.o.fov, (k + 1) / n), S = this.o.see; P.push(0, 0, 0, Math.sin(a0) * S, 0, Math.cos(a0) * S, Math.sin(a1) * S, 0, Math.cos(a1) * S); } this.cg = new THREE.BufferGeometry(); this.cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.cone = new THREE.Mesh(this.cg, new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); this.cone.visible = false; this.cone.position.y = 0.07; this.cone.renderOrder = 2; this.b.add(this.cone); this.bang = m(new Shape().box(0.16, 0.5, 0.12, C.red, 0, 0.2, 0, { g: 0.8 }).ball(0.1, C.red, 0, 0.05, 0, { g: 0.8 }).build(), 0, 2.3, 0); this.b.add(this.bang);
  }
  dispose() { this.cg.dispose(); (this.cone.material as THREE.Material).dispose(); }
  reset() { super.reset(); this.i = 0; this.root.position.set(this.x, this.y, this.z); this.bang.visible = false; const q = this.pts[1 % this.pts.length]; this.a = Math.atan2(q[0] - this.x, q[1] - this.z); this.b.rotation.y = this.a; }
  private sees() { const p = G.player, r = this.root.position, dx = p.pos.x - r.x, dz = p.pos.z - r.z, d = Math.hypot(dx, dz); if (p.state !== 'alive' || p.disguise || Math.abs(p.pos.y - r.y) > 1.6 || d > this.o.see) return false; if (d > 0.9 && Math.abs(angDiff(this.a, Math.atan2(dx, dz))) > this.o.fov) return false; return G.level.ray(r.x, r.z, dx / d, dz / d, d, r.y + 0.6, this) >= d - 0.25; }
  protected run(dt: number) {
    const r = this.root.position, P = G.player; const mat = this.cone.material as THREE.MeshBasicMaterial; let mv = 0;
    const walk = (tx: number, tz: number, sp: number) => { const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz); if (d < 0.08) return true; this.a += angDiff(this.a, Math.atan2(dx, dz)) * (1 - Math.exp(-7 * dt)); const s = Math.min(d, sp * dt); r.x += (dx / d) * s; r.z += (dz / d) * s; mv = sp; return false; };
    if (this.st === 0) { mat.color.set(0xffe066); const t = this.pts[(this.i + 1) % this.pts.length]; if (walk(t[0], t[1], this.o.speed)) { this.i = (this.i + 1) % this.pts.length; this.st = 5; this.tm = 0; } if (this.sees()) { this.go(1); this.bang.visible = true; this.snd('alert'); } }
    else if (this.st === 5) { const n = this.pts[(this.i + 1) % this.pts.length]; const t = Math.atan2(n[0] - r.x, n[1] - r.z); if (this.tm > this.o.wait * 0.5) this.a += angDiff(this.a, t) * (1 - Math.exp(-6 * dt)); if (this.sees()) { this.go(1); this.bang.visible = true; this.snd('alert'); } else if (this.tm > this.o.wait) this.go(0); }
    else if (this.st === 1) { mat.color.set(0xff4433); this.a += angDiff(this.a, Math.atan2(P.pos.x - r.x, P.pos.z - r.z)) * 0.3; this.b.position.y = Math.abs(Math.sin(this.tm * 18)) * 0.2; if (this.tm > 0.38) { this.b.position.y = 0; this.go(2); this.snd('zoom'); } }
    else if (this.st === 2) { if (P.state !== 'alive' || P.disguise || this.tm > 2.2) { this.bang.visible = false; this.go(3); } else { const ox = r.x, oz = r.z; walk(P.pos.x, P.pos.z, this.o.dash); if (G.level.blocked(r.x, r.z, r.y, 0.3, 0.6, this)) { r.x = ox; r.z = oz; if (this.tm > 0.6) { this.go(3); this.bang.visible = false; } } } }
    else if (this.tm > 0.9) { const t = this.pts[this.i]; mat.color.set(0xffe066); if (walk(t[0], t[1], this.o.speed * 1.4)) this.go(0); if (this.sees()) { this.go(1); this.bang.visible = true; this.snd('alert'); } }
    if (P.circle(r.x, r.z, 0.5, r.y, r.y + 1.6) && !(P.disguise && this.st !== 2)) this.kill('launch', Math.sin(this.a), Math.cos(this.a));
    this.b.rotation.y = this.a; const w = Math.sin(G.level.time * (mv > 4 ? 26 : 10)) * (mv ? 0.6 : 0); this.legs[0].rotation.x = w; this.legs[1].rotation.x = -w; this.b.rotation.z = w * 0.07;
  }
}
export interface GuardOpt { speed?: number; see?: number; fov?: number; dash?: number; wait?: number }

/** 17. Lampadario/oggetto che cade dall'alto con ombra crescente. */
export class Drop extends Trap {
  poke = true; name = 'Lampadario KADUTA'; private b: THREE.Object3D; private mk: Marker; private v = 0; private o: Required<DropOpt>; private box: Solid; private x0 = 0; private z0 = 0;
  constructor(x: number, y: number, z: number, o: DropOpt = {}) { super(x, y, z); this.o = { h: 6, r: 0.95, delay: 0.32, trig: null, trigR: 1.5, kind: 'chandelier', loop: 0, first: 0, show: true, ...o } as Required<DropOpt>; const k = this.o.kind; if (k === 'box') this.name = 'Scatolone PIOMB'; if (k === 'pan') this.name = 'Padella TONK'; if (k === 'fridge') this.name = 'Frigorifero GELJD'; this.b = m(k === 'box' ? F.carton(1.3, 1.1, 1.3, (x * 7) & 3) : k === 'pan' ? F.pan() : k === 'fridge' ? F.fridge(C.sky) : k === 'wardrobe' ? F.wardrobe(1.5, 2.2) : F.chandelier()); this.root.add(this.b); this.mk = new Marker(this.root); this.box = this.solid(x - 0.55, z - 0.55, x + 0.55, z + 0.55, y, y + (k === 'box' ? 1.1 : 0.5)); }
  reset() { super.reset(); if (!this.x0 && !this.z0) { this.x0 = this.x; this.z0 = this.z; } this.shift(this.x0, this.z0); this.b.position.y = this.o.h; this.b.visible = this.o.show && !this.o.loop; this.b.rotation.set(0, 0, 0); this.mk.off(); this.v = 0; this.box.on = false; this.tm = this.o.loop ? this.o.loop - this.o.first : 0; }
  private shift(x: number, z: number) { this.x = x; this.z = z; this.root.position.x = x; this.root.position.z = z; Object.assign(this.box, { x0: x - 0.55, x1: x + 0.55, z0: z - 0.55, z1: z + 0.55 }); }
  protected run(dt: number) {
    const p = G.player, q = this.o;
    if (this.st === 0) { this.b.rotation.z = Math.sin(G.level.time * 1.7) * 0.05; const t = q.loop ? this.tm > q.loop : p.state === 'alive' && Math.abs(p.pos.y - this.y) < 1.6 && (q.trig ? inRect(p.pos.x, p.pos.z, q.trig) : this.near(q.trigR)); if (t) { this.go(1); this.b.visible = true; this.snd('creak'); } }
    else if (this.st === 1) { this.b.rotation.z = Math.sin(this.tm * 50) * 0.08; this.mk.set(0, 0, 0, q.r, 1); if (!q.loop && this.j < 0.55) { const dx = p.pos.x + p.vel.x * 0.22 - this.x0, dz = p.pos.z + p.vel.z * 0.22 - this.z0, d = Math.hypot(dx, dz) || 1, m = Math.min(d, 1.3) / d; this.shift(damp(this.x, this.x0 + dx * m, 9, dt), damp(this.z, this.z0 + dz * m, 9, dt)); } if (this.tm > q.delay * (0.5 + this.j * 0.8)) this.go(2); }
    else if (this.st === 2) { this.v += 46 * dt; this.b.position.y -= this.v * dt; this.mk.set(0, 0, 0, q.r, 1); if (this.b.position.y < 1.2 && p.circle(this.x, this.z, q.r - 0.2, this.y, this.y + 1.3)) this.kill('squash'); if (this.b.position.y <= 0) { this.b.position.y = 0; this.v = 0; this.mk.off(); this.go(3); this.snd(q.kind === 'chandelier' ? 'glass' : 'slam'); G.cam.shake(0.3); if (q.kind === 'box') G.fx.card(this.x, this.y + 0.4, this.z, 12); else if (q.kind === 'chandelier') G.fx.bits(this.x, this.y + 0.3, this.z, [C.gold, C.ice, C.white], 16); else G.fx.dust(this.x, this.y + 0.2, this.z, 10); if (q.kind !== 'box' || !q.loop) this.box.on = !q.loop; } }
    else if (q.loop && this.tm > 0.35) { this.b.visible = false; this.b.position.y = q.h; this.st = 0; this.tm = 0; this.v = 0; }
  }
}
export interface DropOpt { h?: number; r?: number; delay?: number; trig?: Rect | null; trigR?: number; kind?: 'chandelier' | 'box' | 'pan' | 'fridge' | 'wardrobe'; loop?: number; first?: number; show?: boolean }

/** 18. Albero di Natale killer: sta fermo finché non gli dai le spalle, poi salta. */
export class Leaper extends Trap {
  poke = true; name = 'Albero TRONK'; private b: THREE.Mesh; private mk: Marker; private fx = 0; private fz = 0; private tx = 0; private tz = 0; private o: Required<LeapOpt>; private box: Solid; private jumps = 0;
  constructor(x: number, y: number, z: number, o: LeapOpt = {}) { super(x, y, z); this.o = { reach: 4, r: 0.85, max: 99, rest: 1.0, h: 2.4, tele: 0.34, kind: 'tree', maxD: 5, ...o } as Required<LeapOpt>; if (this.o.kind === 'fridge') this.name = 'Frigo SALTÅ'; if (this.o.kind === 'wardrobe') this.name = 'Armadio BALZÖ'; if (this.o.kind === 'topi') this.name = 'Cespuglio BÖSSO'; if (this.o.kind === 'bbq') this.name = 'Barbecue ZOMP'; this.b = m(this.o.kind === 'topi' ? F.topiary(1) : this.o.kind === 'bbq' ? F.bbq() : this.o.kind === 'tree' ? F.xmasTree(this.o.h) : this.o.kind === 'fridge' ? F.fridge(C.teal) : F.wardrobe(1.3, 1.9)); this.root.add(this.b); this.mk = new Marker(G.level.root); this.smash = true; this.box = this.solid(0, 0, 0, 0, y, y + 1.8); }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.b.position.y = 0; this.b.rotation.set(0, 0, 0); this.b.scale.setScalar(1); this.mk.off(); this.jumps = 0; this.place(); }
  destroy(c?: number[]) { super.destroy(c ?? [C.greenD, C.green, C.woodD]); this.mk.off(); }
  private place() { const p = this.root.position; Object.assign(this.box, { x0: p.x - 0.4, x1: p.x + 0.4, z0: p.z - 0.4, z1: p.z + 0.4 }); }
  protected run() {
    const p = G.player, r = this.root.position;
    if (this.st === 0) { if (this.tm > (this.jumps ? this.o.rest : 0) && this.jumps < this.o.max && this.near(this.o.reach) && !p.disguise) { this.go(1); this.snd('growl', 0.7); } }
    else if (this.st === 1) { this.b.rotation.z = Math.sin(this.tm * 55) * 0.08; this.b.scale.set(1.1, 0.88, 1.1); if (this.tm > this.o.tele) { this.go(2); this.box.on = false; this.fx = r.x; this.fz = r.z; let dx = p.pos.x + p.vel.x * 0.16 - r.x, dz = p.pos.z + p.vel.z * 0.16 - r.z; const d = Math.hypot(dx, dz) || 1, q = Math.min(d, this.o.maxD) / d; dx *= q; dz *= q; if (G.level.floorAt(r.x + dx, r.z + dz, this.y + 0.6) < this.y - 0.7) { dx = dz = 0; } this.tx = r.x + dx; this.tz = r.z + dz; this.snd('jumpy'); } }
    else if (this.st === 2) { const k = clamp(this.tm / 0.5, 0, 1); r.x = lerp(this.fx, this.tx, k); r.z = lerp(this.fz, this.tz, k); this.b.position.y = Math.sin(k * Math.PI) * 2.3; this.b.scale.set(0.92, 1.1, 0.92); this.b.rotation.z = 0; this.mk.set(this.tx, this.y, this.tz, this.o.r, k); if (k > 0.86 && p.circle(r.x, r.z, this.o.r - 0.2, this.y, this.y + 1.3)) this.kill('squash'); if (k >= 1) { this.mk.off(); this.go(0); this.jumps++; this.b.scale.setScalar(1); this.place(); this.box.on = !p.circle(r.x, r.z, 0.7); this.snd('thud'); G.cam.shake(0.18); G.fx.dust(r.x, this.y + 0.1, r.z, 8); if (this.o.kind === 'tree') G.fx.bits(r.x, this.y + 1, r.z, [C.greenD, C.red, C.gold], 6, 0.1); } }
    if (this.st === 0 && !this.box.on && !p.circle(r.x, r.z, 0.7)) this.box.on = true;
  }
}
export interface LeapOpt { reach?: number; r?: number; max?: number; rest?: number; h?: number; tele?: number; kind?: 'tree' | 'fridge' | 'wardrobe' | 'topi' | 'bbq'; maxD?: number }

/** 19. Tappeto sul nulla: sembra un tappeto, è una botola. */
export class Pit extends Trap {
  ground = true;
  name = 'Tappeto VUOTO'; private b: THREE.Mesh; private flo: Solid; private hole: THREE.Mesh; private rim: THREE.Mesh | null = null; private nod = rand(3, 7); /** tolto o rimesso da un copione (l’asta del pavimento) */ private held = false;
  get rect(): Rect { const { w, d } = this.o; return [this.x - w / 2, this.z - d / 2, this.x + w / 2, this.z + d / 2]; } get open() { return this.st === 2; }
  constructor(x: number, y: number, z: number, private o: { w: number; d: number; delay?: number; color?: number; safe?: boolean; tag?: string; /** senza bordi: identico al pavimento */ plain?: boolean; t?: TexName }) { super(x, y, z); this.b = m(o.plain ? new Shape().box(o.w - 0.02, 0.06, o.d - 0.02, o.safe ? o.color ?? C.cream : dim(o.color ?? C.cream, 0.965), 0, -0.051, 0, { sh: 0, b: 0.004, t: o.t ?? 'carpet' }).build() : new Shape().box(o.w, 0.06, o.d, o.color ?? C.purple, 0, -0.05, 0, { sh: 0, b: 0.02 }).frame(o.w - 0.4, o.d - 0.4, o.w - 0.7, o.d - 0.7, 0.02, C.cream).build()); this.root.add(this.b);
    // l'unico indizio di una botola mimetizzata: una fessura larga due centimetri lungo il bordo. Chi guarda bene la vede
    if (o.plain && !o.safe) { this.rim = m(new Shape().frame(o.w + 0.022, o.d + 0.022, o.w - 0.022, o.d - 0.022, 0.013, dim(o.color ?? C.cream, 0.52), 0, 0, { t: 'paint' }).build()); this.rim.castShadow = false; this.root.add(this.rim); } this.flo = this.solid(x - o.w / 2, z - o.d / 2, x + o.w / 2, z + o.d / 2, y - 0.3, y);
    // il buco: nero in fondo, con lo spessore del pavimento sul bordo lontano
    const w = o.w - 0.02, d = o.d - 0.02, e = Math.min(0.34, d * 0.22); this.hole = new THREE.Mesh(new Shape().quad(-w / 2, -d / 2, w / 2, d / 2, 0.012, 0x07070c, { sh: 0, t: 'paint' }).quad(-w / 2, -d / 2, w / 2, -d / 2 + e, 0.014, 0x4a3a30, { sh: 0, t: 'wood' }).quad(-w / 2, -d / 2 + e, w / 2, -d / 2 + e * 1.7, 0.014, 0x231b1a, { sh: 0, t: 'wood' }).build(), MAT); this.hole.visible = false; this.root.add(this.hole); }
  dispose() { this.b.geometry.dispose(); this.hole.geometry.dispose(); this.rim?.geometry.dispose(); }
  reset() { super.reset(); this.held = false; this.shut(); }
  private shut() { this.b.position.set(0, 0, 0); this.b.rotation.set(0, 0, 0); this.b.scale.setScalar(1); this.b.visible = true; this.hole.visible = false; if (this.rim) this.rim.visible = true; this.flo.on = true; }
  /** Dai copioni: la piastrella cade adesso, oppure torna al suo posto. */
  drop() { this.held = true; this.evil = true; this.go(2); this.flo.on = false; this.hole.visible = true; this.snd('fwip'); }
  restore() { this.held = false; this.go(0); this.shut(); }
  protected run(dt: number) { const P = G.player; if (this.st === 2 && P.state === 'alive' && P.pos.y < this.y - 1.5 && P.pos.y > this.y - 6 && P.box(this.rect, this.y - 9, this.y)) { if (!this.kill('fall') && P.god) P.pos.y = this.y - 7; } if (this.o.safe && !this.held) return; if (this.st === 0) { if (P.state === 'alive' && P.onGround && P.box([this.x - this.o.w / 2, this.z - this.o.d / 2, this.x + this.o.w / 2, this.z + this.o.d / 2], this.y - 0.2, this.y + 0.1)) { this.go(1); this.snd('creak'); } else if (this.rim && !this.o.safe) { /* ogni tanto la botola carica si assesta di un soffio, in silenzio */ const u = this.tm - this.nod, k = u > 0 && u < 0.42 ? Math.sin((u / 0.42) * Math.PI) : 0; this.b.position.y = -0.035 * k; this.b.rotation.z = 0.012 * k; if (u > 0 && u - dt <= 0) G.fx.dust(this.x + this.o.w / 2, this.y + 0.03, this.z + rand(-0.4, 0.4) * this.o.d, 1); if (u > 0.42) this.nod = this.tm + rand(4, 8); } } else if (this.st === 1) { this.b.rotation.z = 0; this.b.position.y = -Math.abs(Math.sin(this.tm * 40)) * 0.05; if (this.tm > (this.o.delay ?? 0.22)) { this.go(2); this.flo.on = false; this.hole.visible = true; this.snd('fwip'); } } else if (this.b.visible) { this.b.position.y -= dt * (4 + this.tm * 20); this.b.rotation.x += dt * 3; this.b.scale.x = Math.max(0.2, 1 - this.tm * 2); if (this.tm > 1.2) this.b.visible = false; } }
}

/** 20. Piattaforma mobile (materassini, vassoi): non uccide, ma non aspetta nessuno. */
export class Raft extends Trap {
  ground = true;
  name = 'Zattera'; private b: THREE.Mesh; private s: Solid;
  constructor(x: number, y: number, z: number, private o: { tx: number; tz: number; T: number; phase?: number; w?: number; d?: number; geo?: THREE.BufferGeometry; bob?: number; ty?: number }) { super(x, y, z); const w = o.w ?? 2, d = o.d ?? 2; this.b = m(o.geo ?? F.raft(w, d)); this.root.add(this.b); this.s = this.solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y - 0.25, y); this.s.vx = this.s.vz = 0; this.range = 40; this.always = true; }
  tick(dt: number) { this.run(dt); }
  protected run(dt: number) { const o = this.o, u = (G.level.time / o.T + (o.phase ?? 0)) * TAU, k = 0.5 - 0.5 * clamp(Math.cos(u) * 1.25, -1, 1), r = this.root.position, nx = lerp(this.x, o.tx, k), nz = lerp(this.z, o.tz, k), w = (o.w ?? 2) / 2, d = (o.d ?? 2) / 2; this.s.vx = (nx - r.x) / dt; this.s.vz = (nz - r.z) / dt; if (Math.abs(this.s.vx) > 20) this.s.vx = 0; if (Math.abs(this.s.vz) > 20) this.s.vz = 0; r.x = nx; r.z = nz; const y = lerp(this.y, o.ty ?? this.y, k); r.y = y; this.b.position.y = Math.sin(G.level.time * 2 + this.x) * (o.bob ?? 0.03); Object.assign(this.s, { x0: nx - w, x1: nx + w, z0: nz - d, z1: nz + d, y0: y - 0.25, y1: y }); }
}

/** 21. Inseguitore da arena: converge, si scontra coi colleghi e va in pezzi. */
export class Chaser extends Trap {
  name = 'Mobile SCATENÅT'; private b: THREE.Mesh; private vx = 0; private vz = 0; private o: Required<ChaserOpt>; private bounceT = 0; spent = false;
  constructor(x: number, y: number, z: number, o: ChaserOpt = {}) { super(x, y, z); this.o = { speed: 5, turn: 2.4, delay: 0, kind: 'office', color: C.blue, life: 99, manual: false, ...o } as Required<ChaserOpt>; const k = this.o.kind; this.b = m(k === 'office' ? F.officeChair(this.o.color) : k === 'night' ? F.nightstand(C.white, this.o.color) : k === 'stool' ? F.stool(this.o.color) : k === 'arm' ? F.armchair(this.o.color) : F.chair(C.woodL, this.o.color)); this.root.add(this.b); this.smash = true; this.always = true; }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.vx = this.vz = 0; this.spent = false; this.root.scale.setScalar(1); if (this.o.manual) { this.dead = true; this.hidden = true; this.root.visible = false; } }
  launch(delay = 0) { this.dead = false; this.hidden = false; this.root.visible = true; this.root.position.set(this.x, this.y, this.z); this.go(0); this.tm = -delay; this.vx = this.vz = 0; this.root.scale.setScalar(0.01); }
  destroy(c?: number[]) { super.destroy(c ?? [this.o.color, C.woodL, C.greyD]); this.spent = true; }
  protected run(dt: number) {
    const P = G.player, r = this.root.position; if (this.tm < 0) { this.root.scale.setScalar(0.01); return; } if (this.tm < 0.35) { this.root.scale.setScalar(clamp(this.tm / 0.2, 0.01, 1)); this.b.position.x = Math.sin(this.tm * 80) * 0.05; if (this.tm < dt * 1.5) { G.fx.dust(r.x, r.y + 0.4, r.z, 8); this.snd('poof', 0.6); } return; } if (this.tm < this.o.delay + 0.35) { this.b.position.x = Math.sin(this.tm * 80) * 0.05; return; }
    this.root.scale.setScalar(1); let dx = P.pos.x - r.x, dz = P.pos.z - r.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; const k = 1 - Math.exp(-this.o.turn * dt); if (P.state === 'alive' && !P.disguise) { this.vx = lerp(this.vx, dx * this.o.speed, k); this.vz = lerp(this.vz, dz * this.o.speed, k); }
    r.x += this.vx * dt; r.z += this.vz * dt; this.b.rotation.y = this.o.kind === 'office' ? this.b.rotation.y + dt * 9 : Math.atan2(this.vx, this.vz); this.b.position.y = this.o.kind === 'office' ? 0 : Math.abs(Math.sin(this.tm * 13)) * 0.22; this.bounceT -= dt;
    const w = G.level.blocked(r.x, r.z, r.y, 0.3, 0.55, this); if (w && this.bounceT <= 0) { this.bounceT = 0.15; const cx = clamp(r.x, w.x0, w.x1), cz = clamp(r.z, w.z0, w.z1); if (Math.abs(r.x - cx) > Math.abs(r.z - cz)) this.vx *= -0.8; else this.vz *= -0.8; r.x += this.vx * dt * 2.5; r.z += this.vz * dt * 2.5; }
    if (P.circle(r.x, r.z, 0.34, r.y, r.y + 0.9)) this.kill('launch', this.vx, this.vz);
    for (const t of G.level.traps) if (t !== this && t instanceof Chaser && !t.dead && t.tm > 0.5 && Math.hypot(t.root.position.x - r.x, t.root.position.z - r.z) < 0.72) { t.destroy(); this.destroy(); return; }
    if (this.tm > this.o.life || G.level.floorAt(r.x, r.z, r.y + 0.6) < r.y - 1) this.destroy();
  }
}
export interface ChaserOpt { speed?: number; turn?: number; delay?: number; kind?: 'office' | 'night' | 'stool' | 'chair' | 'arm'; color?: number; life?: number; manual?: boolean }

/** 22. Barriera di cartone: si apre solo a colpi di brugola (o con la palla). */
export class Barrier extends Trap {
  name = 'Barriera'; ballSmash = true; private card: boolean;
  constructor(x: number, y: number, z: number, o: { w?: number; d?: number; h?: number; kind?: 'card' | 'cactus' | 'fence'; ballOnly?: boolean; /** scavalcabile con un salto */ low?: boolean } = {}) { super(x, y, z); const w = o.w ?? 2, d = o.d ?? 0.9, h = o.h ?? 1.5, k = o.kind ?? 'card'; this.card = k !== 'cactus'; if (k === 'cactus') { const n = Math.max(1, Math.round(Math.max(w, d) / 1.1)), hor = w > d; for (let i = 0; i < n; i++) { const c = m(F.cactus(1.5 + (i % 2) * 0.3)), t = -Math.max(w, d) / 2 + ((i + 0.5) * Math.max(w, d)) / n; c.position.set(hor ? t : 0, 0, hor ? 0 : t); this.root.add(c); } } else this.root.add(m(F.boxPile(Math.abs(Math.round(x * 3 + z)) + 1, w, d, h))); this.smash = !o.ballOnly; this.hitR = Math.max(w, d) / 2; this.solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y, y + h + (o.low ? -0.12 : 2)); this.k = k; }
  private k: string; protected run() { if (this.k === 'cactus' && G.player.box([this.sol[0].x0 - 0.12, this.sol[0].z0 - 0.12, this.sol[0].x1 + 0.12, this.sol[0].z1 + 0.12], this.y, this.y + 1.4)) this.kill('launch', G.player.pos.x - this.x, G.player.pos.z - this.z); }
  destroy() { this.dead = true; this.hidden = true; this.root.visible = false; for (const s of this.sol) s.on = false; if (this.card) G.fx.card(this.x, this.y + 0.7, this.z, 22); else G.fx.bits(this.x, this.y + 0.8, this.z, [0x4a9a5e, 0x3c8450, C.pink], 20); G.audio.sfx('rip'); }
}

/** 23. Sgabello-molla a fungo: rimbalzo verticale o lancio direzionato. */
export class Spring extends Trap {
  name = 'Sgabello BOING'; private b: THREE.Mesh; constructor(x: number, y: number, z: number, private o: { vy?: number; vx?: number; vz?: number; color?: number } = {}) { super(x, y, z); this.b = m(F.spring(o.color ?? C.red)); this.root.add(this.b); this.solid(x - 0.42, z - 0.42, x + 0.42, z + 0.42, y, y + 0.5); }
  protected run() { const P = G.player, k = Math.max(0, 1 - this.tm * 3); this.b.scale.set(1 + k * 0.25 * Math.sin(this.tm * 40), 1 - k * 0.35 * Math.cos(this.tm * 40), 1 + k * 0.25 * Math.sin(this.tm * 40)); if (this.tm > 0.2 && P.state === 'alive' && P.circle(this.x, this.z, 0.42, this.y, this.y + 0.75) && P.vel.y <= 0.5) { this.tm = 0; P.bounce(this.o.vy ?? 11.5, this.o.vx ?? 0, this.o.vz ?? 0); this.snd('boing'); G.fx.burstStars(this.x, this.y + 0.8, this.z, 4); } }
}

/** 24. Falsa bandierina: scappa sulle sue gambette appena ti avvicini. */
export class FakeFlag extends Trap {
  name = 'Numeretto BUGJARDO'; private legs: THREE.Mesh[] = []; private i = 0; private cloth: THREE.Mesh; private body = new THREE.Group();
  constructor(x: number, y: number, z: number, private o: { path: [number, number][]; speed?: number; onGo?: () => void }) { super(x, y, z); this.cloth = m(F.slip(), 0, 1.55, 0); this.body.add(m(F.ticket()), this.cloth); this.root.add(this.body); for (const e of [-0.13, 0.13]) { const l = m(new Shape().cyl(0.05, 0.05, 0.36, C.woodL, 0, -0.36, 0, { seg: 6 }).box(0.13, 0.08, 0.24, C.red, 0, -0.4, 0.05).build(), e, 0.4, 0); l.visible = false; this.legs.push(l); this.root.add(l); } this.range = 40; }
  reset() { super.reset(); this.i = 0; this.root.position.set(this.x, this.y, this.z); this.body.position.y = 0; this.root.rotation.y = 0; this.legs.forEach((l) => (l.visible = false)); }
  protected run(dt: number) { this.cloth.rotation.y = Math.sin(G.level.time * 5) * 0.12; const r = this.root.position; if (this.st === 0) { if (this.near(1.9)) { this.go(1); this.legs.forEach((l) => (l.visible = true)); this.snd('alert'); this.o.onGo?.(); } } else if (this.st === 1) { this.body.position.y = 0.4 * clamp(this.tm / 0.15, 0, 1); if (this.tm > 0.28) { this.go(2); this.snd('giggle'); } } else { const t = this.o.path[this.i]; if (!t) { this.hidden = true; this.root.visible = false; this.dead = true; return; } const dx = t[0] - r.x, dz = t[1] - r.z, d = Math.hypot(dx, dz), s = Math.min(d, (this.o.speed ?? 9) * dt); if (d < 0.1) this.i++; else { r.x += (dx / d) * s; r.z += (dz / d) * s; this.root.rotation.y = Math.atan2(dx, dz); } const f = G.level.floorAt(r.x, r.z, r.y + 0.6); if (f > -20) r.y = damp(r.y, f, 15, dt); const w = Math.sin(this.tm * 34); this.legs[0].rotation.x = w; this.legs[1].rotation.x = -w; this.body.position.y = 0.4 + Math.abs(w) * 0.1; this.body.rotation.z = w * 0.1; if (Math.random() < 0.3) G.fx.dust(r.x, r.y, r.z, 1); } }
}

/** 25. Pavimento-minaccia a tempo: getti di vapore, bocchette (zona rettangolare). */
export class Vent extends Trap {
  name = 'Vapore FISKJ'; private o: Required<VentOpt>; private b: THREE.Mesh;
  constructor(x: number, y: number, z: number, o: VentOpt) { super(x, y, z); this.o = { w: 1.4, d: 1.4, period: 2, on: 0.7, phase: 0, kind: 'steam', ...o } as Required<VentOpt>; const s = new Shape().box(this.o.w, 0.05, this.o.d, C.greyD, 0, 0, 0, { b: 0.01 }); const n = Math.round(this.o.w / 0.28); for (let i = 0; i < n; i++) s.box(0.12, 0.02, this.o.d - 0.2, C.black, -this.o.w / 2 + (i + 0.5) * (this.o.w / n), 0.045, 0, { b: 0.004 }); this.b = m(s.build()); this.b.castShadow = false; this.root.add(this.b); if (this.o.kind === 'fire') this.name = 'Fornello FLAMBÉ'; }
  dispose() { this.b.geometry.dispose(); }
  protected run() { const q = this.o, w = G.level.time + Math.sin(G.level.time * 0.61 + this.x * 1.7) * q.period * 0.42 + this.j * q.period, u = (((w + q.phase) % q.period) + q.period) % q.period, on = u > q.period - q.on, warn = !on && u > q.period - q.on - 0.14, x = this.x + rand(-q.w / 2, q.w / 2) * 0.8, z = this.z + rand(-q.d / 2, q.d / 2) * 0.8; if (warn && Math.random() < 0.5) G.fx.dust(x, this.y + 0.1, z, 1, q.kind === 'fire' ? 0xff9a2e : 0xffffff); if (on) { if (q.kind === 'fire') G.fx.flame(x, this.y + 0.2, z, 2, 0.34); else G.fx.dust(x, this.y + rand(0.2, 1.4), z, 2, 0xffffff); if (this.st === 0) { this.st = 1; this.snd(q.kind === 'fire' ? 'flame' : 'steam', 0.6); } if (G.player.box([this.x - q.w / 2 + 0.1, this.z - q.d / 2 + 0.1, this.x + q.w / 2 - 0.1, this.z + q.d / 2 - 0.1], this.y, this.y + 1.5)) this.kill(q.kind === 'fire' ? 'burn' : 'launch', 0, 0); } else this.st = 0; }
}
export interface VentOpt { w?: number; d?: number; period?: number; on?: number; phase?: number; kind?: 'steam' | 'fire' }

/** 26. Oggetti in caduta lungo la scala infinita: corsie fisse, ritmo costante, ombra che avvisa. */
export class Faller extends Trap {
  name = 'Merce in CADUTT'; private b: THREE.Mesh; private L: number; private u = Math.random() * 3; private P = 2; private S = 5; private X = 0;
  constructor(x: number, y: number, z: number, private o: { z1: number; speed: number; period: number; phase?: number; kind: 'gift' | 'ball' | 'box' | 'chair' }) { super(x, y, z); this.b = m(o.kind === 'gift' ? F.gift(C.red, C.gold, 1) : o.kind === 'ball' ? new Shape().ball(0.55, C.pink, 0, 0, 0, { seg: 16 }).cyl(0.14, 0.14, 0.16, C.gold, 0, 0.52, 0).torus(0.54, 0.05, C.gold, 0, 0, 0, { rx: Math.PI / 2 }).build() : o.kind === 'box' ? F.carton(1, 0.9, 1, 1) : F.officeChair(C.teal)); this.b.position.y = o.kind === 'ball' ? 0.6 : 0.15; this.root.add(this.b); this.L = Math.abs(o.z1 - z); this.range = this.L + 24; }
  protected run(dt: number) { const o = this.o; this.u += dt; if (this.u > this.P) { this.u = 0; this.P = o.period * rand(0.7, 1.5); this.S = o.speed * rand(0.75, 1.5); this.X = rand(-0.5, 0.5); } const d = this.u * this.S, on = d < this.L; this.root.visible = on; if (!on) return; this.root.position.z = this.z + d; this.root.position.x = this.x + this.X; this.b.rotation.x += dt * 3; this.b.rotation.y += dt * 1.3; if (G.player.circle(this.x + this.X, this.z + d, 0.42, this.y - 1, this.y + 1.5)) this.kill('launch', 0, 1); }
}
/** 27. Mobili dei crediti: l'unica cosa che temono davvero è essere venduti. */
export class Sold extends Trap {
  name = 'Venduto'; static count = 0; private hop = Math.random() * 6; private b: THREE.Mesh; private gone2 = 0;
  constructor(x: number, y: number, z: number, g: THREE.BufferGeometry, private r: number, a: number) { super(x, y, z); this.b = m(g); this.root.add(this.b); this.root.rotation.y = a; this.range = 27; }
  protected run(dt: number) { const p = G.player.pos, d = Math.hypot(p.x - this.x, p.z - this.z); if (this.gone2 > 0) { this.gone2 += dt; this.root.position.y = this.y + this.gone2 * 9 - this.gone2 * this.gone2 * 9; this.root.rotation.x += dt * 9; if (this.gone2 > 1) { this.dead = true; this.hidden = true; this.root.visible = false; } return; } if (d < 10 && p.x < this.x + 1) { this.hop += dt * 19; this.b.position.y = Math.abs(Math.sin(this.hop)) * 0.24; this.b.rotation.z = Math.sin(this.hop) * 0.1; } if (d < this.r + 0.95) { this.gone2 = 0.01; Sold.count++; G.haptics.play('sold'); this.b.geometry = F.carton(1, 0.35, 0.8, 1); this.b.rotation.z = 0; const s = m(new Shape().box(0.7, 0.03, 0.34, C.red, 0, 0.36, 0, { t: 'paper' }).box(0.6, 0.034, 0.24, C.white, 0, 0.36, 0, { t: 'paper' }).build()); this.root.add(s); G.fx.card(this.x, this.y + 0.7, this.z, 9); G.fx.burstStars(this.x, this.y + 1, this.z, 4); G.audio.sfx(Sold.count % 3 ? 'coin' : 'rip', 0.9); if (Sold.count % 4 === 0) G.audio.sfx('item', 0.5); G.cam.shake(0.1); } }
}
