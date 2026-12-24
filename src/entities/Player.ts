// Il protagonista: corsa, salto, brugola, travestimento da sgabello, e soprattutto le morti.
import * as THREE from 'three';
import { G } from '../core/ctx';
import { Hero, Pose } from '../graphics/Hero';
import { F, C } from '../graphics/MeshFactory';
import { angDiff, clamp, damp, inRect, lerp, rand, Rect } from '../core/util';
import type { Trap } from './Traps';
import { Ragdoll, type Pin } from './Ragdoll';
import { insane } from '../core/Insane';
import type { Solid } from '../levels/LevelBuilder';

export type DeathKind = 'squash' | 'launch' | 'stars' | 'burn' | 'fall' | 'splash' | 'grab';
const SPEED = 5.9, GRAV = 23, JUMP = 7.7, R = 0.3, STEP = 0.52;
/** Hitbox contro le trappole: volutamente più piccola del corpo, a favore del giocatore. */
const HURT = 0.23;

export class Player {
  pos = new THREE.Vector3(); prev = new THREE.Vector3(); private face0 = 0; vel = new THREE.Vector3(); face = 0; /** in piedi davanti al proprio numeretto nessuno può toccarti: un passo più in là sì */ sheltered = false;
  hero = new Hero(); corpse = new Hero();
  state: 'alive' | 'dead' | 'lock' = 'lock'; pose: Pose = 'run'; poseK = 0;
  ground: Solid | null = null; onGround = true; private coyote = 0; private visY = 0;
  deadT = 0; safe = 0; attackT = 0; private hitDone = false; disguise = false; private struggle = 0; private disguiseT = 0;
  speedMul = 1; god = false; fire = false; /** il pulsante Salta è altrove */ noJump = false; auto: { x: number; z: number } | null = null; pushing = 0; climbing = false;
  private corpseT = 99; private ck: DeathKind = 'squash'; private cv = new THREE.Vector3(); private grab = new THREE.Vector3(); private stepT = 0;
  private toolGeo: THREE.BufferGeometry | null = null; private toolGold = false;
  /** a terra come uno straccio: comandi spenti, il corpo va dove vuole lui */ doll = new Ragdoll(); private dollEnd = 0; private up = 0; private upT = 0.6; private pins: Pin[] = []; private body = new Ragdoll();
  /** equilibrio, solo in INSANE: sopra 1 si cade da soli */ wob = 0; private wobA = 0;
  constructor() { this.corpse.root.visible = false; }
  get limp() { return this.doll.on; }
  /** piatto come un foglio per tanti secondi: si passa sotto le porte, non si salta */ flat = 0; private get tall() { return this.flat > 0 ? 0.1 : 1.15; }
  press(sec: number) { this.flat = Math.max(this.flat, sec); this.hero.squash = 0.05; G.audio.sfx('splat'); G.fx.dust(this.pos.x, this.pos.y + 0.1, this.pos.z, 8); G.haptics.play('squash'); }
  /** su ruote: avanza da solo a `v`, si sterza e basta; `pull` è la ruota storta */ ride: { v: number; pull: number } | null = null; /** mondo di profilo: ci si muove solo lungo x, a questa z */ rail: number | null = null;
  /** Si perde ogni dignità: ragdoll con la spinta data. Ci si rialza da fermi, o prima a forza di tasto Salta. */
  /** da quanto lo stanno palleggiando, e tregua appena rialzato: senza, due spintoni in fila lo terrebbero a terra per sempre */ private mob = 0; private grace = 0;
  tumble(vx: number, vy: number, vz: number, spin = 5) {
    if (this.grace > 0 || (this.doll.on && this.mob > 2.6)) return;
    if (this.state !== 'alive' || this.climbing) return; if (this.doll.on) { this.doll.hit(vx * 0.7, vy * 0.7, vz * 0.7); return; }
    this.setDisguise(false, true); this.attackT = 0; this.stunT = 0; this.wob = 0; this.up = 0; this.doll.start(this.pos, this.face, this.cv.set(vx, vy, vz), spin); this.dollEnd = 0; this.onGround = false; this.ground = null; G.haptics.play('shove'); G.fx.burstStars(this.pos.x, this.pos.y + 1, this.pos.z, 5); G.audio.sfx('strillo');
  }
  /** `true` finché si è a terra. */
  private dolling(dt: number) {
    const d = this.doll, I = G.input, L = G.level; if (!d.on) { this.mob = Math.max(0, this.mob - dt); this.grace -= dt; return false; } this.mob += dt; d.step(dt); this.safe = Math.max(0, this.safe - dt); if (I.take('jump') || I.take('use')) { this.dollEnd += 0.16; d.hit(rand(-1.6, 1.6), 2.4, rand(-1.6, 1.6)); G.audio.sfx('squeak', 0.6); }
    const h = d.hips.clone(), y = L.floorAt(h.x, h.z, h.y + 0.25, 0.1); this.pos.set(h.x, h.y - 0.36, h.z); this.vel.copy(d.vel); if (y > -90 && this.pos.y < y) this.pos.y = y; d.write(this.hero, this.pos); if (d.speed < 1.1 && y > h.y - 0.7) this.dollEnd += dt; this.hazards(L); if (this.state !== 'alive') return true;
    if ((this.dollEnd > 0.42 && d.t > 0.7 && y > h.y - 0.9) || (d.t > 4.5 && y > h.y - 0.9)) { d.on = false; this.face = this.face0 = d.face; this.pins = this.hero.freeze(this.face); const g = L.floorAt(h.x, h.z, h.y + 0.45, 0.1); this.pos.set(h.x, g > -90 ? g : h.y - 0.36, h.z); this.pins.forEach((q) => { q.p.y += h.y - 0.36 - this.pos.y; }); this.prev.copy(this.pos); this.visY = this.pos.y; this.vel.set(0, 0, 0); this.onGround = true; this.upT = this.up = 0.62; if (this.mob > 2) this.grace = 1.9; this.mob = Math.min(this.mob, 2); this.safe = Math.max(this.safe, 0.5); this.wob = 0.2; this.grace = Math.max(this.grace, 0.5); this.hero.squash = 1; G.audio.sfx('rialza'); }
    else if (d.t > 6) { d.on = false; G.game.unstick(); }
    return true;
  }

  refreshLook() {
    const s = G.save.d; this.hero.setHat(s.hat); this.corpse.setHat(s.hat);
    const gold = !!s.flags['v.fine']; if (s.tool && (!this.toolGeo || this.toolGold !== gold)) { this.toolGeo = F.brugola(gold ? C.gold : undefined).clone(); this.toolGold = gold; } Hero.big = !!s.flags['u.testa'];
    this.hero.setTool(s.tool ? this.toolGeo : null);
  }
  place(x: number, y: number, z: number, a: number) {
    this.pos.set(x, y, z); this.prev.copy(this.pos); this.vel.set(0, 0, 0); this.face = this.face0 = a; this.visY = y; this.onGround = true; this.state = 'alive'; this.pose = 'run'; this.attackT = 0; this.safe = 0.6; this.setDisguise(false, true); this.hero.root.visible = true; this.hero.squash = 1; this.climbing = false; this.auto = null; this.pushing = 0; this.stunT = 0; this.slip = 0; this.doll.on = false; this.up = 0; this.wob = 0; this.mob = this.grace = 0; this.go.set(0, 0, 0); this.off.set(0, 0, 0); this.flat = 0; this.ride = null; this.rail = null; this.okA.set(x, y, z); this.okB.set(x, y, z); this.okT = 0;
  }
  // ── collisioni con le trappole ──
  private get vuln() { return this.state === 'alive' && this.safe <= 0 && !this.god; }
  inY(y0: number, y1: number) { return this.pos.y + this.tall > y0 && this.pos.y < y1; }
  circle(x: number, z: number, r: number, y0 = -1, y1 = 2) { const dx = this.pos.x - x, dz = this.pos.z - z, q = r + HURT; return dx * dx + dz * dz < q * q && this.inY(y0, y1); }
  box(r: Rect, y0 = -1, y1 = 2) { return inRect(this.pos.x, this.pos.z, r, HURT * 0.7) && this.inY(y0, y1); }
  obb(cx: number, cz: number, hw: number, hd: number, a: number, y0 = -1, y1 = 2) { const dx = this.pos.x - cx, dz = this.pos.z - cz, c = Math.cos(a), s = Math.sin(a), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < hw + HURT * 0.7 && Math.abs(lz) < hd + HURT * 0.7 && this.inY(y0, y1); }
  seg(x0: number, z0: number, x1: number, z1: number, r: number, y0 = -1, y1 = 2) { const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz || 1, t = clamp(((this.pos.x - x0) * dx + (this.pos.z - z0) * dz) / l, 0, 1); return this.circle(x0 + dx * t, z0 + dz * t, r, y0, y1); }

  // ── modalità sviluppatore: ultimo appoggio stabile, a cui tornare dopo una caduta ──
  private okA = new THREE.Vector3(); private okB = new THREE.Vector3(); private okT = 0; private back = new THREE.Vector3(); private backT = 0;
  private track(dt: number) { this.backT -= dt; const g = this.ground; if (!this.onGround || !g || g.ref || g.vx || g.vz || (this.okT += dt) < 0.3) return; this.okT = 0; this.okA.copy(this.okB); this.okB.copy(this.pos); }
  private rescue() {
    G.level.resetTraps(); // come in una vita nuova: i galleggianti affondati tornano a galla
    const o = this.okA, f = G.level.flags[G.save.d.flag], loop = this.backT > 0 && Math.hypot(this.pos.x - this.back.x, this.pos.z - this.back.z) < 0.6; // l'appoggio non c'è più: si torna alla bandierina
    if (loop && f) this.place(f.sx, f.y, f.sz, f.a); else this.place(o.x, o.y, o.z, this.face); this.back.copy(this.pos); this.backT = 2.5; this.safe = 1; G.fx.dust(this.pos.x, this.pos.y + 0.3, this.pos.z, 7);
  }
  /** Il colpo arriva, si vede e si conta, ma non uccide. */
  private devHit(kind: DeathKind, cause: string) {
    const { x, y, z } = this.pos; this.safe = 0.7; this.setDisguise(false, true); this.hero.squash = kind === 'squash' ? 0.35 : 1.4;
    if (kind === 'burn') G.fx.flame(x, y + 0.6, z, 9); else if (kind === 'splash') G.fx.splash(x, y + 0.2, z, 18); if (kind !== 'fall' && kind !== 'splash') { G.fx.burstStars(x, y + 0.9, z, 7); G.audio.sfx('bonk'); G.cam.shake(0.25); } else G.audio.sfx(kind === 'fall' ? 'fall' : 'splash'); G.haptics.play('stun'); G.dev.hit(cause); return true;
  }

  /** `force`: morti di copione, che servono alla storia anche in modalità sviluppatore. */
  kill(kind: DeathKind, cause: string, dx = 0, dz = 0, force = false, by: Trap | null = null) {
    if (!this.vuln || (this.sheltered && !force && kind !== 'fall' && kind !== 'splash')) return false; if (!by && this.foe && G.level.time - this.foeT < 2.2 && G.level.traps.includes(this.foe)) { by = this.foe; cause = by.name; } this.foe = null; if (G.dev.on && !force) return this.devHit(kind, cause);
    if (insane() && kind === 'launch' && by && !force && Math.random() < 0.5) { const l = Math.hypot(dx, dz) || 1; this.safe = 0.9; this.blame(by).tumble((dx / l) * 15, 8.5, (dz / l) * 15, 9); G.audio.sfx('launch'); G.cam.shake(0.5); return false; } // si salva la vita, non la posizione
    if (insane() && kind === 'squash' && by && !force && this.flat <= 0 && Math.random() < 0.4) { this.press(2.6); this.safe = 0.8; return false; }
    const limp = this.doll.on; this.state = 'dead'; this.deadT = 0; this.setDisguise(false, true); this.attackT = 0;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    // il corpo resta in scena mentre il giocatore riparte: la gag finisce, l'attesa no
    const c = this.corpse; c.root.visible = true; c.root.position.copy(this.pos); c.root.rotation.set(0, this.face, 0); c.root.scale.setScalar(1); c.body.visible = true; c.body.rotation.set(0, 0, 0); this.hero.root.visible = false; this.corpseT = 0; this.ck = kind;
    this.cv.set(dx * 11 + rand(-1, 1), 13, dz * 11 + rand(-1, 1)); this.grab.set(this.pos.x + dx, this.pos.y + 1, this.pos.z + dz);
    this.body.on = false; if (kind === 'launch' || kind === 'fall') { const v = kind === 'launch' ? this.cv : this.cv.set(this.vel.x * 0.6, Math.min(-3, this.vel.y), this.vel.z * 0.6), k = insane() ? 1.5 : 1; if (limp) { this.body.copy(this.doll); this.body.hit(v.x * 0.6 * k, v.y * 0.5 * k, v.z * 0.6 * k); } else this.body.start(this.pos, this.face, v.multiplyScalar(k), 7); } this.doll.on = false;
    const { x, y, z } = this.pos;
    if (kind === 'squash') { G.fx.dust(x, y + 0.1, z, 10); G.fx.burstStars(x, y + 0.4, z, 5); G.audio.sfx('splat'); }
    else if (kind === 'launch') { G.fx.burstStars(x, y + 0.8, z, 8); G.fx.dust(x, y + 0.5, z, 5); G.audio.sfx('launch'); }
    else if (kind === 'stars') { G.fx.boom(x, y + 0.6, z, 0.7); G.fx.burstStars(x, y + 0.8, z, 14); G.fx.bits(x, y + 0.8, z, [0x6fc4f2, 0x34549c, 0x7a4a2a, C.skin, C.white], 14, 0.13); c.body.visible = false; G.audio.sfx('pop'); }
    else if (kind === 'burn') { G.fx.flame(x, y + 0.6, z, 16); G.audio.sfx('burn'); }
    else if (kind === 'splash') { G.fx.splash(x, y + 0.2, z, 24); G.audio.sfx('splash'); }
    else if (kind === 'grab') { G.audio.sfx('grab'); G.fx.dust(x, y + 0.5, z, 6); }
    else G.audio.sfx('fall');
    if (kind !== 'fall') { G.cam.shake(0.45); G.game.hitstop(0.06); }
    G.game.onDeath(cause, kind, by); return true;
  }
  private corpseStep(dt: number) {
    const c = this.corpse; if (!c.root.visible) return; this.corpseT += dt; const t = this.corpseT, p = c.root.position;
    if (this.ck === 'squash') { const k = clamp(t / 0.05, 0, 1); c.root.scale.set(lerp(1, 1.75, k), lerp(1, 0.05, k), lerp(1, 1.75, k)); c.animate(dt, 'air', 0); c.body.rotation.x = 0; p.y += 0; }
    else if (this.body.on) { this.body.step(dt); p.copy(this.body.hips); p.y -= 0.36; c.root.rotation.set(0, 0, 0); this.body.write(c, p); if (p.y < G.level.killY - 14) c.root.visible = false; else if (t > 1.6 && insane() && this.body.speed < 0.7) { this.body.on = false; G.insane.litter(c); c.root.visible = false; } if (c.root.visible && !insane() && t > 2.6) { G.fx.dust(p.x, p.y + 0.3, p.z, 10); c.root.visible = false; } if (t < 4) return; }
    else if (this.ck === 'launch' || this.ck === 'fall') { if (this.ck === 'fall') { this.cv.set(0, this.cv.y > 0 ? -4 : this.cv.y - 20 * dt, 0); } else this.cv.y -= 20 * dt; p.addScaledVector(this.cv, dt); c.animate(dt, 'tumble', 0); c.root.rotation.x += dt * 13; c.root.rotation.z += dt * 7; }
    else if (this.ck === 'burn') { c.animate(dt, 'tumble', 0); if (t < 0.7) G.fx.flame(p.x, p.y + 0.5, p.z, 1); c.root.scale.setScalar(Math.max(0.01, 1 - t * 1.1)); }
    else if (this.ck === 'splash') { p.y -= dt * 3; c.animate(dt, 'tumble', 0); }
    else if (this.ck === 'grab') { const k = clamp(t / 0.35, 0, 1); p.lerp(this.grab, k * 0.3); c.root.scale.setScalar(Math.max(0.01, 1 - k)); c.animate(dt, 'tumble', 0); }
    if (t > (this.ck === 'squash' ? 2.4 : 1.6)) c.root.visible = false;
  }
  setDisguise(on: boolean, silent = false) {
    if (on === this.disguise) return; this.disguise = on; this.disguiseT = 0; this.struggle = 0; this.hero.body.visible = !on; this.hero.stool.visible = on;
    if (!silent) { G.fx.dust(this.pos.x, this.pos.y + 0.5, this.pos.z, 9); G.audio.sfx(on ? 'poof' : 'poof2'); }
  }
  // ── umiliazioni non letali ──
  stunT = 0; private slip = 0; /** si sta muovendo per colpa di qualcun altro (spinta, sgambetto, capitombolo) */ get pushed() { return this.doll.on || this.stunT > 0 || this.slip > 0 || this.up > 0; }
  /** Faccia a terra: comandi spenti, trappole no. */
  private foe: Trap | null = null; private foeT = 0;
  /** Chi ti ha spinto per ultimo: se cadi nel vuoto, il merito è suo. */
  blame(t: Trap) { this.foe = t; this.foeT = G.level.time; return this; }
  stun(t: number, vx = 0, vz = 0) { if (this.state !== 'alive' || this.stunT > 0.1) return; if (this.sheltered) vx = vz = 0; if (insane() && !this.sheltered) { const l = Math.hypot(vx, vz), k = 1.7; this.tumble(l > 0.5 ? vx * k : this.vel.x * 1.3 + rand(-2, 2), rand(3.5, 5.5), l > 0.5 ? vz * k : this.vel.z * 1.3 + rand(-2, 2)); return; } G.haptics.play('stun'); this.stunT = t; this.attackT = 0; this.setDisguise(false, true); this.vel.x = vx; this.vel.z = vz; this.slip = Math.max(this.slip, 0.25); this.hero.squash = 0.7; G.fx.burstStars(this.pos.x, this.pos.y + 1, this.pos.z, 4); }
  /** Spintone: si vola via con poca presa. */
  shove(vx: number, vz: number, vy = 4, t = 0.45) { if (this.state !== 'alive' || this.sheltered) return; if (insane() && Math.hypot(vx, vz) > 3) { this.tumble(vx * 1.35, vy * 1.25, vz * 1.35, 7); return; } this.setDisguise(false, true); G.haptics.play('shove'); this.vel.set(vx, vy, vz); this.onGround = false; this.coyote = 0; this.slip = t; this.hero.squash = 1.3; }
  bounce(vy: number, vx = 0, vz = 0) { this.vel.y = vy; if (vx || vz) { this.vel.x = vx; this.vel.z = vz; } this.onGround = false; this.coyote = 0; this.hero.squash = 1.35; }

  step(dt: number) {
    this.still(); this.corpseStep(dt);
    if (this.state === 'dead') { this.deadT += dt; return; }
    if (this.dolling(dt)) return; if (this.ride) this.wob = Math.min(this.wob, 0.5); if (insane()) this.balance(dt); else this.wob = 0;
    this.safe = Math.max(0, this.safe - dt);
    const I = G.input, L = G.level, lock = this.state === 'lock';
    // direzione relativa alla camera
    let ix = 0, iz = 0;
    if (this.auto) { ix = this.auto.x; iz = this.auto.z; } else if (!lock) { const y = G.cam.yaw, c = Math.cos(y), s = Math.sin(y); ix = I.x * c + I.z * s; iz = -I.x * s + I.z * c; }
    if (!lock) {
      if (I.take('power') && G.save.skill('mobile') && this.onGround && this.disguiseT > 0.15) this.setDisguise(!this.disguise);
      if (I.take('use') && G.save.d.tool && !this.disguise && this.attackT <= 0) { this.attackT = 0.3; this.hitDone = false; G.audio.sfx('swing'); G.haptics.play('use'); }
    }
    this.disguiseT += dt;
    if (this.stunT > 0 || this.up > 0.12) { this.stunT -= dt; ix = iz = 0; } this.slip = Math.max(0, this.slip - dt);
    if (this.rail !== null) { iz = 0; this.pos.z = this.rail; this.vel.z = 0; }
    if (this.disguise) { this.struggle = Math.hypot(ix, iz) > 0.5 ? this.struggle + dt : 0; if (this.struggle > 0.45) this.setDisguise(false); ix = iz = 0; }
    const atk = this.attackT > 0; if (atk) { this.attackT -= dt; const k = 1 - this.attackT / 0.3; this.pose = 'attack'; this.poseK = clamp(k, 0, 1); if (!this.hitDone && k > 0.38) { this.hitDone = true; this.swing(); } if (this.attackT <= 0) this.pose = 'run'; }
    // orizzontale
    const ice = this.onGround && (L.zoneAt('ice', this.pos.x, this.pos.z, this.pos.y) || L.iceFn?.(this.pos.x, this.pos.z)), belt = this.onGround ? L.zoneAt('belt', this.pos.x, this.pos.z, this.pos.y) : null;
    const sp = SPEED * this.speedMul * (atk ? 0.72 : 1) * (this.pushing > 0 ? 0.5 : 1); this.pushing = Math.max(0, this.pushing - dt);
    const want = Math.hypot(ix, iz), k = this.slip > 0 ? 1.1 : this.stunT > 0 ? 5 : !this.onGround ? 7 : ice ? (want > 0.1 ? 2.3 : 0.9) : want > 0.1 ? 20 : 26;
    this.vel.x = damp(this.vel.x, ix * sp, k, dt); this.vel.z = damp(this.vel.z, iz * sp, k, dt);
    if (want > 0.08) this.face += angDiff(this.face, Math.atan2(ix, iz)) * (1 - Math.exp(-18 * dt));
    if (this.ride) { this.vel.x = damp(this.vel.x, ix * 8.6 + this.ride.pull, this.onGround ? 4.6 : 1.6, dt); this.vel.z = -this.ride.v; this.face = Math.PI + clamp(-this.vel.x * 0.06, -0.5, 0.5); }
    let mx = this.vel.x, mz = this.vel.z;
    if (belt) { mx += belt.vx ?? 0; mz += belt.vz ?? 0; }
    if (this.ground && this.onGround) { mx += this.ground.vx ?? 0; mz += this.ground.vz ?? 0; }
    if (L.spin && this.onGround) { mx += (this.pos.z - L.spin.cz) * L.spin.w; mz -= (this.pos.x - L.spin.cx) * L.spin.w; }
    this.pos.x += mx * dt; this.pos.z += mz * dt;
    // salto
    this.coyote = this.onGround ? 0.11 : this.coyote - dt;
    if (!lock && this.stunT <= 0 && !this.disguise && G.save.skill('salto') && !this.noJump && this.flat <= 0 && !this.climbing && this.coyote > 0 && I.take('jump')) { this.vel.y = JUMP; this.onGround = false; this.coyote = 0; this.hero.squash = 1.32; if (this.ground) { this.vel.x += (this.ground.vx ?? 0) * 0.8; this.vel.z += (this.ground.vz ?? 0) * 0.8; } G.audio.sfx('jump'); G.haptics.play('jump'); G.regia.hop(); G.wits.jump(); G.fx.dust(this.pos.x, this.pos.y + 0.05, this.pos.z, 4); }
    if (!this.onGround) { const cut = this.vel.y > 2.5 && !I.held.jump && !lock && G.input.touch === false ? 1.5 : 1; this.vel.y -= GRAV * cut * dt; this.pos.y += this.vel.y * dt; /* cadute lunghe: in un passo si fa più dello spessore di un pavimento */ if (this.vel.y < -11) { const top = L.floorAt(this.pos.x, this.pos.z, this.pos.y - this.vel.y * dt + 0.02, 0.12); if (top > this.pos.y) this.pos.y = top; } }
    this.collide(L); this.go.set(this.vel.x, 0, this.vel.z); if (this.pushT > 0) { const gx = (this.pos.x - this.prev.x) / dt, gz = (this.pos.z - this.prev.z) / dt; if (Math.abs(gx) < Math.abs(this.vel.x)) this.go.x = gx; if (Math.abs(gz) < Math.abs(this.vel.z)) this.go.z = gz; }
    // appoggio
    const feet = this.pos.y, y = L.floorAt(this.pos.x, this.pos.z, feet + (this.onGround ? STEP : 0.28), 0.12), gs = L.lastFloor;
    if (this.onGround) {
      if (y >= feet - 0.58) { this.pos.y = y; this.ground = gs; this.vel.y = 0; } else { this.onGround = false; this.ground = null; this.vel.y = Math.min(this.vel.y, 0); }
    } else if (this.vel.y <= 0 && y > -Infinity && feet <= y) {
      const hard = this.vel.y < -6; if (hard && insane()) this.wob += 0.13 + Math.max(0, -this.vel.y - 8.5) * 0.14; this.pos.y = y; this.onGround = true; this.ground = gs; this.hero.squash = hard ? 0.68 : 0.82; if (hard) { G.haptics.play('land'); G.audio.sfx('land'); G.fx.dust(this.pos.x, y + 0.05, this.pos.z, 5); } this.vel.y = 0;
    }
    if (this.state !== 'lock' || this.auto) this.hazards(L); if (G.dev.on) this.track(dt);
    // aspetto
    const v = Math.max(Math.hypot(this.go.x, this.go.z), Math.hypot(this.vel.x, this.vel.z) * 0.5) / SPEED;
    if (this.flat > 0) { this.flat -= dt; this.hero.squash = damp(this.hero.squash, 0.05, 30, dt); if (this.flat <= 0) { G.audio.sfx('pop', 0.6); this.hero.squash = 1.7; this.vel.y = 3.4; this.onGround = false; } } else this.hero.squash = damp(this.hero.squash, 1, 11, dt);
    let pose = this.pose; if (pose === 'run' && !this.onGround) pose = 'air'; if (this.stunT > 0 && this.onGround) pose = 'flop'; if (this.ride && this.pose === 'run') pose = this.onGround ? 'ride' : 'celebrate'; if (this.climbing) { pose = 'climb'; this.hero.phase += dt * v * 9; }
    this.hero.animate(dt, pose, clamp(ice ? want * 0.8 + v * 0.2 : v, 0, 1.2), this.poseK);
    if (this.wob > 0.02) { this.hero.body.rotation.z += Math.sin(this.wobA) * this.wob * 0.5; this.hero.body.rotation.x += Math.cos(this.wobA * 0.7) * this.wob * 0.28; } if (this.up > 0) { this.up -= dt; const k = clamp(1 - this.up / this.upT, 0, 1); this.hero.rise(this.pins, k * k * (3 - 2 * k)); }
    if (this.disguise) { const w = this.struggle > 0 ? Math.sin(this.struggle * 40) * 0.08 : 0; this.hero.stool.rotation.z = w; const j = Math.max(0, 1 - this.disguiseT * 5); this.hero.stool.scale.set(1 + j * 0.3, 1 - j * 0.4, 1 + j * 0.3); }
    if (this.onGround && v > 0.4 && !this.disguise) { this.stepT -= dt * v; if (this.stepT <= 0) { this.stepT = 0.17; G.audio.sfx('step'); if (Math.random() < 0.35) G.fx.dust(this.pos.x, this.pos.y + 0.04, this.pos.z, 1); } }
    if (this.fire) { G.fx.flame(this.pos.x, this.pos.y + 0.5, this.pos.z, 2, 0.3); }
  }
  /** INSANE: stare in piedi è un'abilità. Curve secche, atterraggi pesanti e muri presi in pieno consumano l'equilibrio. */
  private balance(dt: number) {
    const I = G.input, v = Math.hypot(this.vel.x, this.vel.z); if (this.state !== 'alive' || this.disguise || this.auto) { this.wob = 0; return; } const w = Math.hypot(I.x, I.z), y = G.cam.yaw, c = Math.cos(y), s = Math.sin(y), ix = I.x * c + I.z * s, iz = -I.x * s + I.z * c, dot = v > 3 && w > 0.3 ? (ix * this.vel.x + iz * this.vel.z) / (v * w) : 1;
    if (this.onGround && dot < 0.1) this.wob += dt * (0.1 - dot) * 4; if (this.pushT > 0 && v > 3.5) this.wob += dt * 0.95; if (this.grace > 0) this.wob = Math.min(this.wob, 0.6); this.wob = Math.max(0, this.wob - dt * (v > 4 ? 0.55 : 1.2)); this.wobA += dt * (6 + this.wob * 7);
    if (this.wob > 0.25 && this.onGround) { const q = Math.sin(this.wobA) * this.wob * 9 * dt; this.vel.x += Math.cos(this.face) * q; this.vel.z -= Math.sin(this.face) * q; } if (this.wob > 1 && !this.sheltered) { G.regia.combo(); this.tumble(this.vel.x * 1.5, 3.8, this.vel.z * 1.5, 8); }
  }
  private pushT = 0; /** velocità vera: quella che resta dopo muri e mobili. La camera segue questa, non le intenzioni */ go = new THREE.Vector3();
  private hazards(L: typeof G.level) {
    const { x, y, z } = this.pos;
    if (L.zoneAt('water', x, z, y)) { if (this.kill('splash', 'Acqua alta 40 cm') && G.dev.on) this.rescue(); return; }
    if (L.zoneAt('oil', x, z, y)) { if (this.kill('burn', 'Olio per polpette') && G.dev.on) this.rescue(); return; }
    if (y < L.killY) { if (this.god || this.safe > 0) { this.safe = 0; const g = this.god; this.god = false; this.kill('fall', 'Il vuoto'); this.god = g; } else this.kill('fall', 'Il vuoto'); if (G.dev.on) this.rescue(); }
  }
  private collide(L: typeof G.level) {
    const step = this.onGround ? STEP : 0.28, x0 = this.pos.x, z0 = this.pos.z;
    const push = (s: Solid) => {
      if (s.tag === 'ball' || s.y1 <= this.pos.y + step || s.y0 >= this.pos.y + this.tall) return;
      const nx = clamp(this.pos.x, s.x0, s.x1), nz = clamp(this.pos.z, s.z0, s.z1); let dx = this.pos.x - nx, dz = this.pos.z - nz; const d2 = dx * dx + dz * dz;
      if (d2 >= R * R) return;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), q = (R - d) / d; this.pos.x += dx * q; this.pos.z += dz * q; }
      else { const a = this.pos.x - s.x0, b = s.x1 - this.pos.x, c = this.pos.z - s.z0, e = s.z1 - this.pos.z, m = Math.min(a, b, c, e); if (m === a) this.pos.x = s.x0 - R; else if (m === b) this.pos.x = s.x1 + R; else if (m === c) this.pos.z = s.z0 - R; else this.pos.z = s.z1 + R; }
    };
    for (let it = 0; it < 2; it++) { L.near(this.pos.x, this.pos.z, R, push); L.nearLimit(this.pos.x, this.pos.z, R, push); } this.pushT = Math.hypot(this.pos.x - x0, this.pos.z - z0) > 0.03 ? 0.05 : 0;
  }
  /** Colpo di brugola: smonta tutto ciò che è davanti (o tutt'intorno, se potenziato). */
  private swing() {
    const big = G.save.skill('smonta'), reach = big ? 2.35 : 1.6, fx = Math.sin(this.face), fz = Math.cos(this.face); let n = 0;
    for (const t of G.level.traps) {
      if (t.dead || !t.awake) continue; const dx = t.hx - this.pos.x, dz = t.hz - this.pos.z, d = Math.hypot(dx, dz);
      if (d > reach + t.hitR || Math.abs(t.hy - this.pos.y) > 1.8) continue;
      if (!big && d > 0.7 + t.hitR * 0.6 && (dx * fx + dz * fz) / (d || 1) < 0.1) continue;
      if (t.onHit(this.pos.x, this.pos.z)) { n++; if (!t.evil) G.wits.broke(); }
    }
    const cx = this.pos.x + fx * 0.9, cz = this.pos.z + fz * 0.9;
    if (n) { G.audio.sfx('smash'); G.cam.shake(0.25); G.game.hitstop(0.045); G.haptics.play('smash'); } else if (big) G.fx.dust(cx, this.pos.y + 0.6, cz, 3);
  }
  /** Interpolazione visiva tra due passi di fisica. */
  /** nessun movimento fra il passo prima e questo */
  still() { this.prev.copy(this.pos); this.face0 = this.face; }
  /** Il corpo è più largo del cerchio con cui ci si scontra: testa, mani e piedi non devono mai entrare in un muro. Qui si sposta solo il disegno. */
  private off = new THREE.Vector3(); private pt = new THREE.Vector3();
  private keepOut(dt: number, face: number) {
    const h = this.hero, b = h.body, L = G.level, p = this.pos, q = this.pt, c = Math.cos(face), s = Math.sin(face), lo = [0, 0], hi = [0, 0], low = p.y + STEP;
    for (let i = 0; i < 5; i++) {
      const m = h.parts[i ? i + 1 : 0], R0 = i ? (i > 2 ? 0.14 : 0.09) : Hero.big ? 0.6 : 0.37; q.set(0, i ? -0.33 : 0.04, i > 2 ? 0.04 : 0).applyQuaternion(m.quaternion).add(m.position).multiply(b.scale).applyQuaternion(b.quaternion).add(b.position); const x = p.x + q.x * c + q.z * s, y = p.y + q.y, z = p.z - q.x * s + q.z * c, far = Math.hypot(x - p.x, z - p.z) + R0;
      L.near(p.x, p.z, far, (o) => {
        if (o.tag === 'ball' || o.y1 <= low || o.y1 < y - R0 * 0.3 || o.y0 > y + R0 * 0.3) return; const gx = p.x < o.x0 ? o.x0 - p.x : p.x > o.x1 ? p.x - o.x1 : 0, gz = p.z < o.z0 ? o.z0 - p.z : p.z > o.z1 ? p.z - o.z1 : 0; if (gx === 0 && gz === 0) return;
        if (gx >= gz) { if (z + R0 * 0.6 < o.z0 || z - R0 * 0.6 > o.z1) return; if (p.x < o.x0) hi[0] = Math.min(hi[0], o.x0 - R0 - x); else lo[0] = Math.max(lo[0], o.x1 + R0 - x); }
        else { if (x + R0 * 0.6 < o.x0 || x - R0 * 0.6 > o.x1) return; if (p.z < o.z0) hi[1] = Math.min(hi[1], o.z0 - R0 - z); else lo[1] = Math.max(lo[1], o.z1 + R0 - z); }
      });
    }
    const o = this.off, to = (v: number, i: number) => { const w = clamp(lo[i] + hi[i], -0.9, 0.9); return dt > 0 ? damp(v, w, Math.abs(w) > Math.abs(v) ? 40 : 9, dt) : w; }; o.x = to(o.x, 0); o.z = to(o.z, 1);
  }
  render(a: number, dt = 0) {
    const r = this.hero.root, y = lerp(this.prev.y, this.pos.y, a); this.visY = this.onGround && Math.abs(y - this.visY) < 0.8 ? lerp(this.visY, y, 1 - 0.65 ** ((dt > 0.001 ? dt : 1 / 60) * 60)) : y;
    if (this.doll.on) { r.position.lerpVectors(this.prev, this.pos, a); r.rotation.set(0, 0, 0); this.visY = r.position.y; return; }
    r.position.set(lerp(this.prev.x, this.pos.x, a), this.visY, lerp(this.prev.z, this.pos.z, a)); if (!this.climbing) { this.keepOut(dt, this.face); r.position.x += this.off.x; r.position.z += this.off.z; } if (this.climbing) { r.rotation.set(-Math.PI / 2, Math.PI, 0); r.position.y += 0.34; r.position.z += 0.6; } else r.rotation.set(0, this.face0 + angDiff(this.face0, this.face) * a, 0);
  }
}
