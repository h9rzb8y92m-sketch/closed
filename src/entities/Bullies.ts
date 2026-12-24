// I bulli: arredi che non si accontentano di farti fuori. Sgambetti, sberle, porte in faccia, inseguimenti alle spalle.
import * as THREE from 'three';
import { G } from '../core/ctx';
import { C, F } from '../graphics/MeshFactory';
import { Shape, mesh } from '../graphics/Shape';
import { insane } from '../core/Insane';
import { DV, Dir, Rect, TAU, angDiff, clamp, damp, dirAng, inRect, lerp, pick, rand, smooth } from '../core/util';
import { Trap } from './Traps';
import { Hero } from '../graphics/Hero';
import type { Solid, Zone } from '../levels/LevelBuilder';

const m = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { const o = mesh(g); o.position.set(x, y, z); return o; };
/** Tutti i mobili vicini si scompisciano. */
export const laugh = (x: number, z: number, r = 9) => { for (const t of G.level.traps) if (!t.dead && Math.hypot(t.hx - x, t.hz - z) < r) t.giggle = rand(0.6, 1.3); G.audio.sfx('laugh', 0.6); };

/** Tappeto SGAMBETT: si sfila mentre ci passi sopra. Faccia a terra, risate. */
export class TripRug extends Trap {
  name = 'Tappeto SGAMBETT'; private b: THREE.Mesh; /** spessore del tappeto fisso su cui è steso */ lift = 0;
  constructor(x: number, y: number, z: number, private o: { w: number; d: number; c?: number; c2?: number }) { super(x, y, z); const c = o.c ?? C.purple, k = o.c2 ?? C.cream; this.b = m(new Shape().box(o.w, 0.028, o.d, c, 0, 0, 0, { b: 0.01, sh: 0, t: 'carpet' }).frame(o.w - 0.02, o.d - 0.02, o.w - 0.3, o.d - 0.3, 0.038, c, 0, 0, { t: 'carpet' }).frame(o.w - 0.3, o.d - 0.3, o.w - 0.55, o.d - 0.55, 0.038, k, 0, 0, { t: 'carpet' }).frame(o.w - 0.55, o.d - 0.55, 0, 0, 0.038, c, 0, 0, { t: 'carpet' }).build()); this.b.castShadow = false; this.root.add(this.b); }
  dispose() { this.b.geometry.dispose(); }
  reset() { super.reset(); this.b.position.set(0, this.lift, 0); this.b.scale.set(1, 1, 1); }
  protected run() { const P = G.player, o = this.o; if (this.st === 0) { if (P.state === 'alive' && P.onGround && P.stunT <= 0 && Math.hypot(P.vel.x, P.vel.z) > 2 && Math.abs(P.pos.y - this.y) < 0.4 && inRect(P.pos.x, P.pos.z, [this.x - o.w / 2 + 0.5, this.z - o.d / 2 + 0.35, this.x + o.w / 2 - 0.5, this.z + o.d / 2 - 0.35])) { this.go(1); P.blame(this).stun(0.75, P.vel.x * 0.75, P.vel.z * 0.75); G.regia.combo(); this.snd('fwip'); this.snd('smack'); setTimeout(() => laugh(this.x, this.z), 180); } } else { const k = clamp(this.tm / 0.25, 0, 1); this.b.position.x = -G.player.vel.x * 0.05 * k; this.b.scale.x = 1 - k * 0.45; this.b.position.y = this.lift + Math.sin(k * Math.PI) * 0.15; /* si ristende da solo, senza sparire e ricomparire */ if (this.tm > 2.6) { const u = clamp((this.tm - 2.6) / 0.4, 0, 1); this.b.position.x *= 1 - u; this.b.scale.x = 0.55 + 0.45 * smooth(u); if (u >= 1) this.go(0); } } }
}

/** Armadio SBERLA: l'anta si spalanca e ti spedisce dove non volevi andare. */
export class Slapper extends Trap {
  name = 'Armadio SBERLA'; private door: THREE.Group; private d: [number, number];
  constructor(x: number, y: number, z: number, private o: { dir: Dir; c?: number; force?: number; reach?: number; push?: Dir }) {
    super(x, y, z); const c = o.c ?? C.walnut; this.d = DV[o.dir]; this.root.rotation.y = dirAng(o.dir); this.root.add(m(F.wardrobe(1.6, 2.4, c))); this.door = new THREE.Group(); this.door.position.set(-0.8, 0.12, 0.36); this.door.add(m(new Shape().box(1.5, 2.0, 0.09, c, 0.75, 0, 0, { t: 'wood' }).ball(0.06, C.gold, 1.35, 1, 0.08, { seg: 8 }).box(0.5, 0.5, 0.1, C.white, 0.95, 0.75, -0.1, { t: 'fabric', b: 0.12 }).build())); this.root.add(this.door); const a = this.d[0] !== 0; this.solid(x - (a ? 0.4 : 0.85), z - (a ? 0.85 : 0.4), x + (a ? 0.4 : 0.85), z + (a ? 0.85 : 0.4), y, y + 2.4);
  }
  dispose() { this.door.children.forEach((c) => (c as THREE.Mesh).geometry.dispose()); }
  reset() { super.reset(); this.door.rotation.y = 0; }
  protected run() {
    const P = G.player, p = P.pos, [dx, dz] = this.d, rx = p.x - this.x, rz = p.z - this.z, u = rx * dx + rz * dz, v = Math.abs(rx * dz - rz * dx), R = this.o.reach ?? 1.9;
    if (this.st === 0) { if (this.tm > 0.5 && P.state === 'alive' && !P.disguise && u > 0 && u < R && v < 1 && Math.abs(p.y - this.y) < 1) { this.go(1); this.snd('creak'); } }
    else if (this.st === 1) { this.door.rotation.y = -0.18 * Math.sin(this.tm * 30); if (this.tm > 0.06 + this.j * 0.22) this.go(2); }
    else if (this.st === 2) { this.door.rotation.y = -2.1 * clamp(this.tm / 0.08, 0, 1); if (this.tm > 0.03 && u < R + 0.2 && u > 0 && v < 1.3 && P.state === 'alive' && P.stunT <= 0) { const q = this.o.push ? DV[this.o.push] : [dx, dz], F2 = (this.o.force ?? 11) * rand(0.85, 1.25); P.blame(this).shove(q[0] * F2 + rand(-1.5, 1.5), q[1] * F2 + rand(-1.5, 1.5), rand(3.5, 6.5), 0.55); this.snd('smack'); G.cam.shake(0.3); laugh(this.x, this.z, 8); } if (this.tm > 0.5) this.go(3); }
    else { this.door.rotation.y = -2.1 * (1 - smooth(this.tm / 0.7)); if (this.tm > 1.1) { this.j = Math.random(); this.go(0); } }
  }
}

/** Arredo curioso: si gira a guardarti, a scatti, e non fa altro. Per ora. */
export class Watcher extends Trap {
  name = 'Arredo curioso'; private b: THREE.Mesh; private a: number; private from = 0; private to = 0;
  constructor(x: number, y: number, z: number, g: THREE.BufferGeometry, private a0 = 0, r = 0.42) { super(x, y, z); this.a = a0; this.b = m(g); this.root.add(this.b); this.solid(x - r, z - r, x + r, z + r, y, y + 0.95); this.range = 20; }
  reset() { super.reset(); this.a = this.a0; this.b.position.y = 0; this.root.rotation.y = this.a; }
  protected run() {
    const p = G.player.pos;
    if (this.st === 0) { if (this.tm < 0.35 + this.j * 0.5 || !this.near(10)) return; const t = Math.atan2(p.x - this.x, p.z - this.z); if (Math.abs(angDiff(this.a, t)) < 0.4) return; this.from = this.a; this.to = this.a + clamp(angDiff(this.a, t), -1.1, 1.1); this.j = Math.random(); this.go(1); this.snd('creak', 0.4); }
    else { const k = clamp(this.tm / 0.24, 0, 1); this.a = this.from + (this.to - this.from) * smooth(k); this.root.rotation.y = this.a; this.b.position.y = Math.sin(k * Math.PI) * 0.07; if (k >= 1) this.go(0); }
  }
}

/** Si muove solo quando gli dai le spalle. Nani, sedie, peluche: basta voltarsi. */
export class Creeper extends Trap {
  private b: THREE.Mesh; private look = 0; private box: Solid; private seen = false; private nap = 0; name: string;
  constructor(x: number, y: number, z: number, private o: { kind?: 'gnome' | 'chair' | 'bear' | 'dummy' | 'horse'; speed?: number; range?: number; c?: number; lethal?: number } = {}) { super(x, y, z); const k = o.kind ?? 'gnome', c = o.c ?? C.red; this.name = k === 'gnome' ? 'Nano GUARDJÅN' : k === 'chair' ? 'Sedia SEGUGJO' : k === 'bear' ? 'Orsetto ABBRACC' : k === 'horse' ? 'Cavallo DÖNDOL' : 'Manichino FISSÅ'; this.b = m(k === 'gnome' ? F.gnome(c) : k === 'chair' ? F.chair(C.woodL, c) : k === 'bear' ? F.bear(1, o.c ?? 0xb07a4a) : k === 'horse' ? F.horse(o.c ?? C.pink) : F.dummy(c, 1)); this.root.add(this.b); this.box = this.solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, y, y + 1.2); this.smash = true; this.look = rand(TAU); }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = this.look; this.seen = false; this.nap = 0; this.box.on = true; this.place(); }
  private place() { const p = this.root.position; Object.assign(this.box, { x0: p.x - 0.28, x1: p.x + 0.28, z0: p.z - 0.28, z1: p.z + 0.28 }); }
  protected run(dt: number) {
    const P = G.player, r = this.root.position; let dx = P.pos.x - r.x, dz = P.pos.z - r.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; this.box.on = d > 0.75; if (this.nap > 0) { this.nap -= dt; return; } if (P.state !== 'alive' || P.disguise || d > (this.o.range ?? 9) || Math.abs(P.pos.y - r.y) > 1.3) return;
    const back = Math.abs(angDiff(P.face, Math.atan2(-dx, -dz))) > 1.25; if (!back) { if (!this.seen && this.st === 1) { this.snd('stick', 0.5); this.giggle = 0.12; } this.seen = true; this.go(0); return; }
    if (this.seen || this.st === 0) { this.seen = false; this.st = 1; this.tm = 0; } if (this.tm < 0.16 || P.sheltered) return; const sp = (this.o.speed ?? 4.9) * (0.85 + this.j * 0.4), nx = r.x + dx * sp * dt, nz = r.z + dz * sp * dt; this.root.rotation.y = Math.atan2(dx, dz); if (!G.level.blocked(nx, nz, r.y, 0.24, 0.55, this) && G.level.floorAt(nx, nz, r.y + 0.6) > r.y - 0.3) { r.x = nx; r.z = nz; } else if (!G.level.blocked(nx, r.z, r.y, 0.24, 0.55, this)) r.x = nx; else if (!G.level.blocked(r.x, nz, r.y, 0.24, 0.55, this)) r.z = nz; this.b.position.y = Math.abs(Math.sin(this.tm * 17)) * 0.13; this.place(); if (Math.random() < dt * 5) this.snd('step', 0.8);
    if (d < 0.72) { this.nap = 2; this.box.on = false; if (this.j < (this.o.lethal ?? 0.6)) this.kill('launch', dx, dz); else { P.blame(this).shove(dx * 10, dz * 10, 4.5, 0.5); this.snd('smack'); laugh(r.x, r.z); this.go(0); this.seen = true; } }
  }
}

/** Pallone MATTJA: fisica vera, rimbalzi mai uguali, nessun preavviso. */
export class WildBall extends Trap {
  /** ultimo rimbalzo sentito: un pallone alla volta, se no è una grandinata */ static heard = -9;
  name = 'Pallone MATTJA'; private b: THREE.Mesh; private v = new THREE.Vector3(); private r: number;
  constructor(x: number, y: number, z: number, private o: { rect: Rect; r?: number; kind?: 'beach' | 'pouf' | 'toy'; c?: number; fury?: number }) { super(x, y, z); this.r = o.r ?? rand(0.45, 0.8); this.b = m(o.kind === 'pouf' ? F.pouf(this.r, o.c ?? C.orange) : F.beachBall(this.r)); this.root.add(this.b); if (o.kind === 'pouf') this.name = 'Pouf BOING'; this.range = 36; this.smash = true; }
  reset() { super.reset(); const R = this.o.rect; this.root.position.set(rand(R[0] + 1, R[2] - 1), this.y + rand(0.8, 4), rand(R[1] + 1, R[3] - 1)); const a = rand(TAU), s = rand(2, 5.5); this.v.set(Math.sin(a) * s, rand(-1, 5), Math.cos(a) * s); if (!this.evil) { const p = this.root.position; this.v.set(0, 0, 0); p.y = Math.max(this.y, G.level.floorAt(p.x, p.z, this.y + 4.2)) + this.r; this.b.scale.setScalar(1); } }
  protected run(dt: number) {
    const p = this.root.position, R = this.o.rect, k = this.o.fury ?? 1, P = G.player; this.v.y -= 19 * dt; p.addScaledVector(this.v, dt); this.b.rotation.x += this.v.z * dt * 1.4; this.b.rotation.z -= this.v.x * dt * 1.4;
    for (const [a, lo, hi] of [['x', R[0], R[2]], ['z', R[1], R[3]]] as ['x' | 'z', number, number][]) if (p[a] < lo + this.r || p[a] > hi - this.r) { p[a] = clamp(p[a], lo + this.r, hi - this.r); this.v[a] *= -rand(0.7, 1.15); }
    const f = Math.max(this.y, G.level.floorAt(p.x, p.z, p.y + 0.3)); if (p.y - this.r < f && this.v.y < 0) { p.y = f + this.r; const hard = Math.random(); this.v.y = (hard < 0.18 ? rand(2, 3.5) : hard > 0.8 ? rand(9, 11.5) : rand(5, 8.2)) * Math.sqrt(k); const a = Math.random() < 0.32 && P.state === 'alive' && !P.sheltered ? Math.atan2(P.pos.x - p.x, P.pos.z - p.z) : Math.atan2(this.v.x, this.v.z) + rand(-1.3, 1.3), s = rand(1.6, 6.2) * k; this.v.x = Math.sin(a) * s; this.v.z = Math.cos(a) * s; const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (d < 10 && G.level.time - WildBall.heard > 0.16) { WildBall.heard = G.level.time; G.audio.sfx('boing', clamp(1 - d / 11, 0.05, 0.42)); } }
    const sq = clamp(1 - (p.y - f - this.r) * 4, 0, 1) * 0.2; this.b.scale.set(1 + sq, 1 - sq, 1 + sq); if (P.circle(p.x, p.z, this.r * 0.75, p.y - this.r, p.y + this.r * 0.8)) if (insane() && this.v.y > -8.5) { P.blame(this); G.insane.flip(p.x, p.z, this.v); } else if (this.kill(this.v.y < -3 ? 'squash' : 'launch', this.v.x, this.v.z)) this.snd('pallone');
  }
}

/** Porta SBATT: aperta finché non ci credi. */
export class SlamDoor extends Trap {
  name = 'Porta SBATT'; private l: THREE.Mesh; private s: Solid; private z2: boolean; private w: number;
  constructor(x: number, y: number, z: number, o: { along?: 'x' | 'z'; w?: number; c?: number }) { super(x, y, z); this.w = o.w ?? 2.4; this.z2 = o.along === 'z'; this.root.rotation.y = this.z2 ? Math.PI / 2 : 0; const c = o.c ?? C.teal; this.root.add(m(F.doorFrame(this.w, C.white))); this.l = m(new Shape().box(this.w, 2.1, 0.12, c, this.w / 2, 0, 0, { t: 'wood' }).box(this.w * 0.7, 0.75, 0.14, c, this.w / 2, 0.2, 0, { t: 'wood', sh: 0.3 }).box(this.w * 0.7, 0.75, 0.14, c, this.w / 2, 1.1, 0, { t: 'wood', sh: 0.3 }).ball(0.07, C.gold, this.w * 0.9, 1, 0.12, { seg: 8 }).ball(0.07, C.gold, this.w * 0.9, 1, -0.12, { seg: 8 }).build(), -this.w / 2, 0, 0); this.root.add(this.l); this.s = this.solid(x - (this.z2 ? 0.15 : this.w / 2), z - (this.z2 ? this.w / 2 : 0.15), x + (this.z2 ? 0.15 : this.w / 2), z + (this.z2 ? this.w / 2 : 0.15), y, y + 3); }
  dispose() { this.l.geometry.dispose(); }
  reset() { super.reset(); this.s.on = false; this.l.rotation.y = -1.9; }
  protected run(dt: number) {
    const P = G.player, p = P.pos, n = this.z2 ? p.x - this.x : p.z - this.z, t = this.z2 ? p.z - this.z : p.x - this.x, by = Math.abs(t) < this.w / 2 + 0.3 && Math.abs(p.y - this.y) < 1.2 && P.state === 'alive';
    if (this.st === 0) { this.l.rotation.y = damp(this.l.rotation.y, -1.9, 6, dt); if (this.tm > 0.5 && by && !P.sheltered && Math.abs(n) < 1.15 + this.j * 0.5) this.go(1); }
    else if (this.st === 1) { const k = clamp(this.tm / 0.13, 0, 1); this.l.rotation.y = -1.9 * (1 - k); if (k >= 1) { this.s.on = true; this.snd('slam'); G.cam.shake(0.25); if (by && Math.abs(n) < 0.42) this.kill('squash', 0, 0); else if (by && Math.abs(n) < 1.6) { const s = Math.sign(n) || 1; P.blame(this).stun(0.5, this.z2 ? s * 7 : 0, this.z2 ? 0 : s * 7); this.snd('smack'); laugh(this.x, this.z, 8); } this.go(2); } }
    else if (this.tm > 0.9 + this.j * 1.6) { this.s.on = false; this.j = Math.random(); this.go(3); this.snd('creak'); } if (this.st === 3) { this.l.rotation.y = damp(this.l.rotation.y, -1.9, 7, dt); if (this.tm > 2.2 + this.j * 2) this.go(Math.random() < 0.5 ? 0 : 3); }
  }
}

/** Ombra IN SALDO: una copia scontata di te che rifà i tuoi passi, in ritardo. Se ti fermi, ti raggiunge. */
export class Shadow extends Trap {
  even = true;
  name = 'Tu (seconda scelta)'; private h = new Hero(); private q: number[][] = [];
  constructor(x: number, y: number, z: number, private o: { rect: Rect; lag?: number }) { super(x, y, z); this.root.add(this.h.root); this.always = true; this.h.root.traverse((c) => { const k = c as THREE.Mesh; if (k.isMesh) k.material = SHADE; }); this.root.position.set(0, 0, 0); }
  reset() { super.reset(); this.root.position.set(0, 0, 0); this.q = []; this.h.root.visible = false; }
  protected run(dt: number) {
    const P = G.player, p = P.pos; if (P.state !== 'alive') return; const inR = inRect(p.x, p.z, this.o.rect); if (!inR && this.q.length === 0) return; if (P.sheltered) { this.q = []; this.h.root.visible = false; return; }
    this.q.push([p.x, p.y, p.z, P.face, P.onGround ? 1 : 0]); const n = Math.round((this.o.lag ?? 1.35) / dt); if (this.q.length < n) return; const s = this.q.shift()!; if (!this.h.root.visible) { this.h.root.visible = true; G.fx.dust(s[0], s[1] + 0.6, s[2], 12, 0x55507a); this.snd('ghost'); G.audio.sfx('ghost'); } if (!inR) { this.q = []; this.h.root.visible = false; G.fx.dust(s[0], s[1] + 0.6, s[2], 12, 0x55507a); return; }
    this.h.root.position.set(s[0], s[1], s[2]); this.h.root.rotation.y = s[3]; this.h.animate(dt, s[4] ? 'run' : 'air', 1); if (Math.random() < 0.3) G.fx.dust(s[0], s[1] + 0.5, s[2], 1, 0x55507a); if (P.circle(s[0], s[2], 0.22, s[1], s[1] + 1.1)) this.kill('grab', 0, 0);
  }
}
const SHADE = new THREE.MeshLambertMaterial({ color: 0x4a4470, emissive: 0x2a1f55, transparent: true, opacity: 0.82 });

/** Muletto CARJKO: segue la sua corsia e non frena per nessuno. */
export class Forklift extends Trap {
  name = 'Muletto CARJKO'; private i = 0; private a = 0; private w = 0; private L = 0;
  constructor(private pts: [number, number][], y: number, private o: { speed?: number; trig?: Rect | null; loop?: number; load?: boolean; g?: THREE.BufferGeometry; name?: string }) { super(pts[0][0], y, pts[0][1]); if (o.name) this.name = o.name; this.root.add(m(o.g ?? F.fork())); if (o.load !== false && !o.g) this.root.add(m(F.carton(1, 0.9, 0.9, 1), 0, 0.2, 1.25)); this.range = 46; for (let i = 1; i < pts.length; i++) this.L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); }
  reset() { super.reset(); this.i = 0; this.w = rand(0, 1.2); this.root.position.set(this.x, this.y, this.z); const q = this.pts[1]; this.a = Math.atan2(q[0] - this.x, q[1] - this.z); this.root.rotation.y = this.a; }
  protected run(dt: number) {
    const P = G.player, r = this.root.position; if (this.st === 0) { if (this.o.trig ? P.state === 'alive' && inRect(P.pos.x, P.pos.z, this.o.trig) && Math.abs(P.pos.y - this.y) < 2 : this.tm > this.w) { this.go(1); this.snd('horn'); } return; }
    const t = this.pts[this.i + 1]; if (!t) { if (this.tm > this.L / (this.o.speed ?? 8) + (this.o.loop ?? 1) * (0.5 + this.j)) { this.j = Math.random(); this.reset(); if (this.o.trig) { this.go(0); } else this.go(1); } return; }
    const dx = t[0] - r.x, dz = t[1] - r.z, d = Math.hypot(dx, dz), s = Math.min(d, (this.o.speed ?? 8) * (0.8 + this.j * 0.45) * dt); if (d < 0.12) { this.i++; return; } r.x += (dx / d) * s; r.z += (dz / d) * s; this.a += angDiff(this.a, Math.atan2(dx, dz)) * (1 - Math.exp(-9 * dt)); this.root.rotation.y = this.a; if (Math.random() < 0.3) G.fx.dust(r.x, r.y + 0.1, r.z, 1, 0xb0b0b0); if (P.obb(r.x + Math.sin(this.a) * 0.4, r.z + Math.cos(this.a) * 0.4, 0.62, 1.45, this.a, r.y, r.y + 1.7)) this.kill('launch', dx, dz);
  }
}

/** Letto RIBALT: ci sali, si chiude. */
export class FoldBed extends Trap {
  name = 'Letto RIBALT'; private b: THREE.Group; private s: Solid; private d: [number, number];
  constructor(x: number, y: number, z: number, o: { dir: Dir; c?: number }) { super(x, y, z); this.d = DV[o.dir]; this.root.rotation.y = dirAng(o.dir); this.b = new THREE.Group(); this.b.position.z = -1.2; const k = m(F.bed(1.7, o.c ?? C.blue)); k.position.z = 1.2; this.b.add(k); this.root.add(this.b); const a = this.d[0] !== 0; this.s = this.solid(x - (a ? 1.2 : 0.87), z - (a ? 0.87 : 1.2), x + (a ? 1.2 : 0.87), z + (a ? 0.87 : 1.2), y - 0.1, y + 0.6); }
  reset() { super.reset(); this.b.rotation.x = 0; this.b.position.z = -1.2; }
  protected run() {
    const P = G.player, p = P.pos, s = this.s, on = P.state === 'alive' && P.onGround && inRect(p.x, p.z, [s.x0, s.z0, s.x1, s.z1], -0.1) && Math.abs(p.y - s.y1) < 0.15;
    const [dx, dz] = this.d, fw = (p.x - this.x) * dx + (p.z - this.z) * dz, sd = Math.abs((p.x - this.x) * dz - (p.z - this.z) * dx), foot = P.state === 'alive' && fw > 1.1 && fw < 2.35 && sd < 0.95 && Math.abs(p.y - this.y) < 0.6;
    if (this.st === 5) { const k = clamp(this.tm / 0.1, 0, 1) * (1 - smooth((this.tm - 0.25) / 0.5)); this.b.position.z = -1.2 + 1.05 * k; if (this.tm < 0.16 && foot) { P.blame(this).shove(dx * 10, dz * 10, 5.5, 0.6); this.snd('boing'); this.snd('smack'); laugh(this.x, this.z); this.tm = 0.16; } if (this.tm > 0.9) { this.b.position.z = -1.2; this.go(6); } return; } if (this.st === 6) { if (this.tm > 2.4 + this.j * 2) { this.j = Math.random(); this.go(0); } return; }
    if (this.st === 0) { if (on) { this.go(1); this.snd('creak'); } else if (foot && !P.sheltered && this.tm > 0.4) { this.go(5); this.snd('zoom'); } } else if (this.st === 1) { if (this.tm > 0.12 + this.j * 0.35) { this.go(2); this.snd('zoom'); } }
    else if (this.st === 2) { const k = clamp(this.tm / 0.14, 0, 1); this.b.rotation.x = -1.45 * k; if (on || (Math.hypot(p.x - this.x, p.z - this.z) < 1.1 && p.y < this.y + 1.6 && p.y > this.y + 0.3)) { if (this.j < 0.5) this.kill('squash', -this.d[0], -this.d[1]); else { P.blame(this).shove(this.d[0] * 11, this.d[1] * 11, 8.5, 0.7); this.snd('boing'); laugh(this.x, this.z); } } if (this.tm > 0.5) this.go(3); } else { this.b.rotation.x = -1.45 * (1 - smooth(this.tm / 0.8)); if (this.tm > 1) { this.j = Math.random(); this.go(0); } }
  }
}

/** Scala mobile AL KONTRARJO: cambia verso quando le va, di solito a due gradini dalla fine. */
export class Escalator extends Trap {
  ground = true;
  name = 'Scala mobile KONTRARJA'; /** va sempre avanti, senza ripensamenti */ steady = false; private z0: Zone; private bars: THREE.Mesh[] = []; private v = 0; private tgt = 0; private left = 0; private u = 0;
  constructor(x: number, y: number, z: number, private o: { dir: Dir; len: number; rise: number; w: number; mood?: number }) { super(x, y, z); const [dx, dz] = DV[o.dir], X = x + dx * o.len, Z = z + dz * o.len, h = o.w / 2, a = dx !== 0; this.z0 = { r: [Math.min(x, X) - (a ? 0 : h), Math.min(z, Z) - (a ? h : 0), Math.max(x, X) + (a ? 0 : h), Math.max(z, Z) + (a ? h : 0)], y0: Math.min(y, y + o.rise) - 0.5, y1: Math.max(y, y + o.rise) + 0.6, kind: 'belt', vx: 0, vz: 0 }; G.level.zones.push(this.z0); this.root.rotation.y = dirAng(o.dir); for (let i = 0; i < Math.ceil(o.len / 1.0); i++) { const b = m(new Shape().box(o.w - 0.1, 0.03, 0.12, C.yellow, 0, 0, 0, { b: 0.005, g: 0.3 }).build()); b.castShadow = false; this.bars.push(b); this.root.add(b); } this.always = true; }
  dispose() { this.bars.forEach((b) => b.geometry.dispose()); }
  reset() { super.reset(); this.tgt = this.v = Math.random() < (this.o.mood ?? 0.5) ? 2.4 : -2.2; this.left = rand(1.4, 3.6); }
  protected run(dt: number) {
    const o = this.o, [dx, dz] = DV[o.dir], P = G.player, on = inRect(P.pos.x, P.pos.z, this.z0.r) && P.pos.y > this.z0.y0 && P.pos.y < this.z0.y1, k = ((P.pos.x - this.x) * dx + (P.pos.z - this.z) * dz) / o.len; this.left -= dt * (on ? 1 : 0.4); if (this.steady) { this.left = 9; this.tgt = 2.6; this.st = 9; }
    if (this.left < 0) { this.left = rand(1.2, 3.4); this.tgt = this.tgt > 0 ? -rand(2, 4.4) : rand(1.6, 3.2); if (on) this.snd('door'); } if (on && k > 0.72 && this.j > 0.45 && this.st === 0) { this.st = 1; this.tgt = -7.6; this.left = 1.1; this.snd('tapestop'); laugh(this.x, this.z, 12); } if (!on && this.st === 1 && this.tm > 3) { this.go(0); this.j = Math.random(); }
    this.v = damp(this.v, this.tgt, 6, dt); this.z0.vx = dx * this.v; this.z0.vz = dz * this.v; this.u = (((this.u + this.v * dt) % 1) + 1) % 1; const n = Math.max(1, Math.round(Math.abs(o.rise) / 0.25)); this.bars.forEach((b, i) => { const s = (i + this.u) % o.len; b.visible = s < o.len; const y = o.rise > 0 ? (Math.floor((s / o.len) * n) + 1) * 0.25 : -Math.floor((s / o.len) * n) * 0.25; b.position.set(0, y + 0.01, s); });
  }
}

/** Montacarichi: sale, scende, si ferma a metà e fa finta di niente. */
export class Lift extends Trap {
  ground = true;
  name = 'Montacarichi IN PAUSA'; private b: THREE.Mesh; private s: Solid; private yy = 0; private hold = 0; private joke = 0;
  constructor(x: number, y: number, z: number, private o: { ty: number; w?: number; d?: number; speed?: number; auto?: boolean }) { super(x, y, z); const w = o.w ?? 2.4, d = o.d ?? 2.4; this.b = m(new Shape().box(w, 0.2, d, C.greyD, 0, -0.2, 0, { t: 'metal' }).box(w, 0.02, 0.25, C.yellow, 0, 0, -d / 2 + 0.13).box(w, 0.02, 0.25, C.yellow, 0, 0, d / 2 - 0.13).box(0.5, 1.4, 0.5, C.greyL, 0, -1.6, 0, { t: 'metal' }).box(0.3, 9, 0.3, C.metal, 0, -10.4, 0).build()); this.root.add(this.b); this.s = this.solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y - 0.3, y); this.range = 40; }
  dispose() { this.b.geometry.dispose(); }
  reset() { super.reset(); this.yy = 0; this.joke = Math.random(); this.hold = 0.3; this.apply(); }
  private apply() { this.root.position.y = this.y + this.yy; this.s.y1 = this.y + this.yy; this.s.y0 = this.s.y1 - 0.3; }
  protected run(dt: number) {
    const P = G.player, o = this.o, H = o.ty - this.y, on = P.state === 'alive' && inRect(P.pos.x, P.pos.z, [this.s.x0, this.s.z0, this.s.x1, this.s.z1]) && Math.abs(P.pos.y - this.s.y1) < 0.3, sp = o.speed ?? 2.6; const move = (t: number, v: number) => { const old = this.yy, d = t - this.yy, s = Math.sign(d) * Math.min(Math.abs(d), v * dt); this.yy += s; this.apply(); if (on && P.onGround) { P.pos.y += this.yy - old; } return Math.abs(d) < 0.02; };
    if (this.st === 0) { if (on && this.tm > this.hold) { this.go(1); this.snd('rumble'); } } else if (this.st === 1) { if (this.joke < 0.4 && Math.abs(this.yy) > Math.abs(H) * 0.6) { this.go(4); this.snd('tapestop'); return; } if (move(H, sp)) { this.go(2); this.snd('stick'); } } else if (this.st === 2) { if (this.tm > (on ? 3 : 1.4)) this.go(3); } else if (this.st === 3) { if (move(0, sp * 1.3)) { this.joke = Math.random(); this.hold = 0.4; this.go(0); } }
    else { if (this.tm < 0.8) { this.b.position.x = Math.sin(this.tm * 60) * 0.03; return; } if (this.tm < 0.86) { G.hud.say('Peso eccessivo. Non della merce.', 1.8); G.audio.sfx('locked'); this.tm = 0.87; } this.b.position.x = 0; this.joke = 1; if (this.j < 0.5) this.st = 1; else if (move(0, 9)) { this.snd('slam'); G.cam.shake(0.3); if (on) { P.blame(this).stun(0.6); laugh(this.x, this.z); } this.j = 0; this.hold = 0.5; this.go(0); } }
  }
}

/** Parete SPINGI: scaffale su ruote che ti accompagna fuori dal pavimento. */
export class Pusher extends Trap {
  name = 'Scaffale SPINGJ'; private s: Solid; private k = 0; private d: [number, number]; private hw: number; private hd: number;
  constructor(x: number, y: number, z: number, private o: { dir: Dir; w: number; travel: number; speed?: number; trig?: Rect | null; g?: THREE.BufferGeometry; rest?: number; wind?: number }) { super(x, y, z); this.d = DV[o.dir]; this.root.add(m(o.g ?? F.shelf(o.w, 1.9, 0.6, C.teal, 9))); this.root.rotation.y = dirAng(o.dir); const a = this.d[0] !== 0; this.hw = a ? 0.32 : o.w / 2; this.hd = a ? o.w / 2 : 0.32; this.s = this.solid(x - this.hw, z - this.hd, x + this.hw, z + this.hd, y, y + 1.9); this.range = 34; }
  reset() { super.reset(); this.k = 0; this.move(); }
  private move() { const X = this.x + this.d[0] * this.k, Z = this.z + this.d[1] * this.k; this.root.position.x = X; this.root.position.z = Z; Object.assign(this.s, { x0: X - this.hw, x1: X + this.hw, z0: Z - this.hd, z1: Z + this.hd }); }
  protected run(dt: number) {
    const o = this.o, P = G.player, p = P.pos, [dx, dz] = this.d, u = (p.x - this.x) * dx + (p.z - this.z) * dz, v = Math.abs((p.x - this.x) * dz - (p.z - this.z) * dx);
    if (this.st === 0) { if (this.tm > 0.4 && P.state === 'alive' && Math.abs(p.y - this.y) < 1.5 && (o.trig ? inRect(p.x, p.z, o.trig) : u > 0 && u < o.travel && v < o.w / 2)) { this.go(1); this.snd('squeak'); } } else if (this.st === 1) { this.root.rotation.z = Math.sin(this.tm * 70) * 0.02; if (this.tm > (o.wind ?? 0.1) + this.j * 0.3) { this.root.rotation.z = 0; this.go(2); this.snd('roll'); } }
    else if (this.st === 2) { this.k = Math.min(o.travel, this.k + (o.speed ?? 8) * dt); this.move(); if (P.state === 'alive' && v < o.w / 2 + 0.2 && u > this.k && u < this.k + 0.75 && p.y < this.y + 1.5) P.blame(this).shove(dx * (o.speed ?? 8) * 1.15, dz * (o.speed ?? 8) * 1.15, 1.5, 0.3); if (this.k >= o.travel) { this.go(3); this.snd('thud'); } } else if (this.tm > (o.rest ?? 0.6)) { this.k = Math.max(0, this.k - 2.6 * dt); this.move(); if (this.k <= 0) { this.j = Math.random(); this.go(0); } }
  }
}

/** Robot ASPIRJA: gira per conto suo. Quando è di cattivo umore ti fa lo sgambetto. */
export class Vacuum extends Trap {
  name = 'Robot ASPIRJA'; private a = rand(TAU); private mood = 0; private b: THREE.Mesh;
  constructor(x: number, y: number, z: number, private o: { rect: Rect }) { super(x, y, z); this.b = m(new Shape().cyl(0.36, 0.36, 0.14, C.black, 0, 0.04, 0, { seg: 18, t: 'plastic' }).cyl(0.2, 0.2, 0.03, C.greyL, 0, 0.18, 0, { seg: 14 }).box(0.3, 0.05, 0.03, C.red, 0, 0.1, 0.35, { g: 0.8 }).build()); this.root.add(this.b); this.smash = true; }
  dispose() { this.b.geometry.dispose(); }
  reset() { super.reset(); this.root.position.set(this.x, this.y, this.z); this.a = rand(TAU); }
  protected run(dt: number) { const r = this.root.position, P = G.player, p = P.pos, d = Math.hypot(p.x - r.x, p.z - r.z), hunt = this.j > 0.45 && d < 5 && P.state === 'alive' && !P.sheltered && P.stunT <= 0; if (hunt) this.a += angDiff(this.a, Math.atan2(p.x - r.x, p.z - r.z)) * (1 - Math.exp(-3.4 * dt)); const s = hunt ? 5 : 1.9, nx = r.x + Math.sin(this.a) * s * dt, nz = r.z + Math.cos(this.a) * s * dt; if (!inRect(nx, nz, this.o.rect, -0.4) || G.level.blocked(nx, nz, r.y, 0.34, 0.1, this)) { this.a += rand(1.6, 4.4); this.snd('stick', 0.3); } else { r.x = nx; r.z = nz; } this.root.rotation.y = this.a; if ((this.mood -= dt) < 0 && d < 0.62 && Math.abs(p.y - r.y) < 0.3 && P.onGround) { this.mood = 2; P.blame(this).stun(0.6, Math.sin(this.a) * 5, Math.cos(this.a) * 5); this.snd('smack'); laugh(r.x, r.z, 7); } }
}
/** Arredo che non fa niente. Ma può ridere, o sobbalzare quando la Direzione vuole farti venire un colpo. */
export class Decoy extends Trap {
  name = 'Arredo innocente'; constructor(x: number, y: number, z: number, g: THREE.BufferGeometry, a = 0, box: [number, number, number] | null = null) { super(x, y, z); this.root.add(m(g)); this.root.rotation.y = a; if (box) this.solid(x - box[0], z - box[1], x + box[0], z + box[1], y, y + box[2]); this.odds = 0; }
  protected run() { /* davvero niente */ }
}
void lerp; void pick;

/** Appoggio INFIDO: materassino, vassoio, mensola. Qualcuno regge, qualcuno si sgonfia appena ti fidi. */
export class Floaty extends Trap {
  ground = true;
  name: string; private b: THREE.Mesh; private s: Solid; private k = 0;
  constructor(x: number, y: number, z: number, private o: { w: number; d: number; g: THREE.BufferGeometry; r?: number; t?: number; name?: string; gy?: number; bob?: number; /** affonda piano, in tanti secondi, invece di sparire da sotto i piedi */ sink?: number }) { super(x, y, z); this.name = o.name ?? 'Materassino SGONFJ'; this.b = m(o.g, 0, o.gy ?? 0, 0); this.b.rotation.y = o.r ?? 0; this.root.add(this.b); this.s = this.solid(x - o.w / 2, z - o.d / 2, x + o.w / 2, z + o.d / 2, y - 0.3, y); this.always = true; }
  reset() { super.reset(); this.k = 0; this.b.visible = true; this.b.rotation.z = 0; this.b.position.y = this.o.gy ?? 0; this.s.y0 = this.y - 0.3; this.s.y1 = this.y; }
  tick(dt: number) { this.tm += dt; const o = this.o, P = G.player, on = P.state === 'alive' && P.onGround && P.ground === this.s; const w = Math.sin(G.level.time * 1.7 + this.x) * (o.bob ?? 0.035);
    if (this.st === 0) { this.b.position.y = (o.gy ?? 0) + w - (on ? 0.05 : 0); if (on && this.evil) { this.go(o.sink ? 3 : 1); this.snd('creak'); } } else if (this.st === 3) this.sinking(dt, on); else if (this.st === 1) { this.b.rotation.z = Math.sin(this.tm * 46) * 0.06; if (this.tm > (o.t ?? 0.34) * (0.6 + this.j * 0.9)) { this.go(2); this.s.on = false; this.snd('fwip'); G.fx.dust(this.x, this.y, this.z, 6); } } else if (this.st === 2) { this.k += dt; this.b.position.y = (o.gy ?? 0) - this.k * this.k * 9; this.b.rotation.z = this.k * 0.8; if (this.k > 1.1) this.b.visible = false; if (this.tm > 2.6) { this.k = 0; this.b.visible = true; this.b.rotation.z = 0; this.s.on = true; this.go(0); } } }
  /** In piscina: si sgonfia piano con chi ci sta sopra. C'è il tempo di accorgersene, di pentirsi e di saltare. */
  private sinking(dt: number, on: boolean) {
    const o = this.o, T = o.sink! * (0.85 + this.j * 0.4); if (on) this.k += dt / T; else if (this.k < 1) this.k = Math.max(0, this.k - dt * 0.22); const k = Math.min(this.k, 1), dy = k * k * 0.42 + Math.max(0, this.k - 1) * 3; this.s.y1 = this.y - dy; this.s.y0 = this.s.y1 - 0.3; this.b.position.y = (o.gy ?? 0) - dy + Math.sin(this.tm * 9) * 0.012; this.b.rotation.z = Math.sin(this.tm * 7) * 0.05 * (0.4 + k);
    if (on && Math.random() < dt * (6 + k * 16)) G.fx.splash(this.x + rand(-0.8, 0.8), this.y - 0.25, this.z + rand(-0.8, 0.8), 1); if (on && this.tm > 0.5) { this.tm = 0; this.snd('creak', 0.4 + k * 0.4); }
    if (this.k >= 1) { this.s.on = false; this.k += dt * 0.9; if (this.k > 1.5) this.b.visible = false; if (this.k > 2.6) this.reset(); } else if (this.k <= 0 && !on) this.reset();
  }
  protected run() { /* gestito in tick */ }
}

/** Martello PENDOLJ: oscilla, si ferma, riparte quando passi. */
export class Pendulum extends Trap {
  name = 'Martello PENDOLJ'; private g = new THREE.Group(); private u = 0; private pause = 0; private w = 1;
  constructor(x: number, y: number, z: number, private o: { axis: 'x' | 'z'; len?: number; amp?: number; speed?: number; g?: THREE.BufferGeometry }) { super(x, y, z); const L = o.len ?? 4.2; this.g.position.y = L + 0.75; this.g.add(m(o.g ?? new Shape().box(0.14, L, 0.14, C.wood, 0, -L, 0, { t: 'wood' }).box(0.7, 0.62, 1.25, C.red, 0, -L - 0.3, 0, { t: 'metal', b: 0.08 }).box(0.76, 0.68, 0.2, C.greyD, 0, -L - 0.33, 0.55).box(0.76, 0.68, 0.2, C.greyD, 0, -L - 0.33, -0.55).build())); this.root.add(this.g); this.root.rotation.y = o.axis === 'x' ? Math.PI / 2 : 0; this.range = 32; }
  dispose() { this.g.children.forEach((c) => (c as THREE.Mesh).geometry.dispose()); }
  reset() { super.reset(); this.u = rand(TAU); this.w = rand(0.75, 1.35); this.pause = 0; }
  protected run(dt: number) { const o = this.o, L = o.len ?? 4.2, A = o.amp ?? 1.05; if (this.pause > 0) this.pause -= dt; else { const p0 = Math.sin(this.u); this.u += dt * (o.speed ?? 2.3) * this.w; if (Math.abs(p0) > 0.985 && Math.random() < dt * 5) { this.pause = rand(0.2, 1.1); this.w = rand(0.75, 1.45); } } const a = Math.sin(this.u) * A; this.g.rotation.x = a; const d = -Math.sin(a) * L, y = this.y + 0.75 + L - Math.cos(a) * L, X = this.x + (o.axis === 'x' ? d : 0), Z = this.z + (o.axis === 'x' ? 0 : d); if (Math.abs(a) < 0.12 && this.tm > 0.6) { this.tm = 0; this.snd('swing', 0.9); } if (this.pause <= 0 && G.player.obb(X, Z, 0.32, 0.6, o.axis === 'x' ? Math.PI / 2 : 0, y - 0.35, y + 0.4)) this.kill('launch', o.axis === 'x' ? -Math.sign(Math.cos(this.u)) : 0, o.axis === 'x' ? 0 : -Math.sign(Math.cos(this.u))); }
}
