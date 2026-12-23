// IL RECLAMO: un colosso montato con gli arredi che ti hanno ucciso più volte. Ogni partita ha il suo. Tre pratiche, sette bulloni.
import { T } from '../core/i18n';
import * as THREE from 'three';
import { G } from '../core/ctx';
import { F, C } from '../graphics/MeshFactory';
import { mesh, Shape } from '../graphics/Shape';
import { DashLine, Marker, Trap } from './Traps';
import { TAU, clamp, damp, lerp, pick, rand } from '../core/util';
import type { Level } from '../levels/LevelBuilder';

type Co = Generator<number, void, void>;
const HOT = new THREE.MeshBasicMaterial({ color: 0xffe06a, transparent: true, opacity: 0.92, depthWrite: false });
const PHASE = [2, 2, 3];

/** Dal nome di chi ti ha ucciso al suo modello: il boss si costruisce da qui. */
const MODELS: [string, () => THREE.BufferGeometry][] = [['Libreria', () => F.shelf(2, 2.6, 0.6, C.wood, 3)], ['Scaffale', () => F.shelf(2, 1.9, 0.6, C.teal, 9)], ['Sedia APP', () => F.chair(C.woodL, C.red)], ['Sedia SEG', () => F.chair(C.woodL, C.red)], ['Sedia', () => F.officeChair(C.blue)], ['Sgabello', () => F.stool(C.yellow)], ['Comodino', () => F.nightstand(C.white, C.teal)], ['Lampadario', () => F.chandelier()], ['Lampada', () => F.lampFull(C.red)], ['Tavolino', () => F.coffeeTable()], ['Bancone', () => F.counter(1.5, C.orange)], ['Divano', () => F.sofa(C.teal, 2.2)], ['Tappeto', () => F.roll(0.5, 1.8, C.red)], ['Mattarello', () => F.rollPin(2, 0.4)], ['Rotolone', () => F.roll(0.6, 2, C.green)], ['Ombrellone', () => F.umbrella(C.red, C.white, false)], ['Sdraio', () => F.sunbed()], ['Pensile', () => F.cabinet()], ['Cassettiera', () => F.dresser(1.5, 1.2, 3)], ['Forno', () => F.oven()], ['Fornello', () => F.oven()], ['Pouf', () => F.pouf(0.7)], ['Pallone', () => F.beachBall(0.6)], ['Appendiabiti', () => F.coatRack()], ['Pacco', () => F.gift()], ['Lavapavimenti', () => F.washer()], ['Carrello', () => F.trolley()], ['Guardia', () => F.wardrobe(1.4, 2)], ['Armadio', () => F.wardrobe(1.4, 2)], ['Scatolone', () => F.carton(1.2, 1, 1.2, 1)], ['Padella', () => F.pan()], ['Frigo', () => F.fridge(C.teal)], ['Albero', () => F.xmasTree(2)], ['Cespuglio', () => F.topiary(1)], ['Barbecue', () => F.bbq()], ['Nano', () => F.gnome()], ['Orsetto', () => F.bear()], ['Cavallo', () => F.horse()], ['Manichino', () => F.dummy(C.purple, 1)], ['Tu ', () => F.dummy(C.sky, 1)], ['Muletto', () => F.fork()], ['Trenino', () => F.train()], ['Letto', () => F.bed(1.4, C.red)], ['Martello', () => F.crate()], ['Porta', () => F.door(C.teal, 1.6)], ['Vapore', () => F.toilet()], ['Il vuoto', () => F.tomb(1)], ['Acqua', () => F.tub()]];
const modelOf = (n: string) => (MODELS.find(([k]) => n.startsWith(k)) ?? MODELS[3])[1]();
/** I tre nemici più prolifici della partita (o tre d'ufficio, per chi è stato fin troppo bravo). */
function enemies(): { n: string; g: THREE.BufferGeometry }[] { const k = Object.entries(G.save.d.killers).filter(([q]) => !q.startsWith('Il Reclamo')).sort((a, b) => b[1] - a[1]).map(([q]) => q), d = ['Sedia SKIZZA', 'Libreria KROLLA', 'Divano GNAM']; const o: string[] = []; for (const q of [...k, ...d]) if (o.length < 3 && !o.includes(q)) o.push(q); return o.map((n) => ({ n, g: modelOf(n) })); }

/** Il corpo: torso d'armadio, testa televisore in diretta, braccia e corona fatte coi tuoi carnefici. */
class Colossus {
  root = new THREE.Group(); private head = new THREE.Group(); private arms: THREE.Group[] = []; private t = 0; swing = 0;
  constructor(E: { n: string; g: THREE.BufferGeometry }[]) {
    const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, k = 1, ry = 0, rx = 0, rz = 0, to: THREE.Object3D = this.root) => { const m = mesh(g); m.position.set(x, y, z); m.scale.setScalar(k); m.rotation.set(rx, ry, rz); to.add(m); return m; };
    put(F.desk(), 0, -6.2, 2.0, 3.4); put(F.wardrobe(2.4, 3, C.walnut), 0, -3.4, 0, 1.55); put(E[0].g, 0, 0.6, 0.3, 1.5); for (const s of [-1, 1]) { put(E[1].g, s * 2.4, 0.2, 0, 1.35, s * 0.5, 0, s * 0.4); put(E[2].g, s * 1.7, -1.6, 0.9, 1.1, s * 0.4, 0.2, s * 0.25); const a = new THREE.Group(); a.position.set(s * 2.9, 0.9, 0); for (let i = 0; i < 3; i++) put([E[0], E[1], E[2]][i].g, s * 0.3, -0.9 - i * 1.25, 0.2 + i * 0.35, 0.85, i * 1.3, 0.2, s * 0.15, a); this.arms.push(a); this.root.add(a); }
    this.head.position.set(0, 3.1, 0.4); const tv = new Shape().box(3.2, 2.3, 0.9, C.black, 0, -1.15, -0.3, { t: 'plastic', b: 0.1 }).box(0.08, 1.1, 0.08, C.metal, -0.5, 1.1, -0.3, { rz: 0.5 }).box(0.08, 1.1, 0.08, C.metal, 0.5, 1.1, -0.3, { rz: -0.5 }).build(); put(tv, 0, 0, 0, 1, 0, 0, 0, this.head); const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.95), new THREE.MeshBasicMaterial({ map: G.regia.tex })); scr.position.z = 0.17; this.head.add(scr); for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.2; put(E[i % 3].g, Math.sin(a) * 1.9, 1.2 + Math.cos(a) * 0.7, -0.4, 0.45, 0, 0, -a, this.head); } this.root.add(this.head);
  }
  update(dt: number, p: THREE.Vector3) { this.t += dt; const r = this.root.position; this.swing = Math.max(0, this.swing - dt * 1.6); this.head.rotation.y = clamp(Math.atan2(p.x - r.x, p.z - r.z), -0.6, 0.6); this.head.rotation.z = Math.sin(this.t * 1.3) * 0.06; this.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.x = Math.sin(this.t * 1.4 + i) * 0.16 - Math.sin(this.swing * Math.PI) * 2.1; a.rotation.z = s * (0.18 + Math.sin(this.t * 1.1 + i) * 0.07); }); }
}

/** Bullone Maestoso: il nucleo vulnerabile, si smonta con la brugola. */
class Core extends Trap {
  name = 'Bullone MAESTOSO'; on = false; vy = 0; h = 0; life = 0; private mk: Marker; private b: THREE.Mesh; onBreak: () => void = () => {};
  constructor(x: number, y: number, z: number) { super(x, y, z); this.b = mesh(new Shape().box(1.0, 0.9, 1.0, 0x2f8f5b, 0, 0, 0, { b: 0.08 }).box(1.04, 0.16, 1.04, C.gold, 0, 0.36, 0, { g: 0.5 }).cyl(0.36, 0.36, 0.26, C.gold, 0, 0.9, 0, { seg: 6, g: 0.75 }).cyl(0.17, 0.17, 0.5, 0xffe9a0, 0, 1.1, 0, { seg: 10, g: 0.9 }).ball(0.2, C.white, 0, 0.55, 0.46, { g: 0.8, seg: 12 }).ball(0.1, 0x111118, 0, 0.55, 0.63, { seg: 8 }).build()); this.root.add(this.b); this.mk = new Marker(this.root); this.always = true; this.hitR = 1; }
  reset() { super.reset(); this.on = false; this.dead = true; this.hidden = true; this.root.visible = false; }
  drop(x: number, z: number, life: number) { this.dead = false; this.hidden = false; this.root.visible = true; this.root.position.set(x, this.y, z); this.h = 13; this.vy = 0; this.on = true; this.life = life; this.go(0); this.snd('fall'); }
  off() { this.on = false; this.dead = true; this.hidden = true; this.root.visible = false; }
  onHit() { if (!this.on || this.h > 0.9) return false; const p = this.root.position; this.off(); G.fx.boom(p.x, p.y + 0.6, p.z, 1.3); G.fx.burstStars(p.x, p.y + 0.8, p.z, 16); G.fx.bits(p.x, p.y + 0.8, p.z, [C.gold, 0xffe9a0, 0x2f8f5b], 22, 0.17); this.onBreak(); return true; }
  dispose() { this.b.geometry.dispose(); }
  protected run(dt: number) {
    if (this.st === 0) { this.vy += 34 * dt; this.h -= this.vy * dt; this.mk.set(0, 0, 0, 1.0, clamp(1 - this.h / 13, 0.1, 1)); if (this.h <= 0) { this.h = 0; this.go(1); this.mk.off(); this.snd('slam'); G.cam.shake(0.45); G.fx.dust(this.hx, this.y + 0.1, this.hz, 12); if (G.player.circle(this.hx, this.hz, 0.75, this.y, this.y + 1.4)) this.kill('squash'); } }
    else { this.life -= dt; const w = this.life < 1.6 ? Math.sin(this.tm * 40) * 0.07 : 0; this.b.rotation.z = w; this.b.scale.setScalar(1.28 + Math.sin(this.tm * 7) * 0.07); const s = G.level.spin; if (s) { const p = this.root.position, dx = p.x - s.cx, dz = p.z - s.cz; p.x += dz * s.w * dt; p.z -= dx * s.w * dt; } if (Math.random() < dt * 9) G.fx.spark(this.hx, this.y + 1.2, this.hz, 2, 0xffe27a); if (this.life <= 0) { this.go(2); } if (this.st === 2) { this.h += 0; this.off(); G.fx.dust(this.hx, this.y + 0.6, this.hz, 12); this.snd('poof2'); } }
    this.b.position.y = this.h;
  }
}

export class Boss {
  private E = enemies(); private a = new Colossus(this.E); private co: Co | null = null; private wait = 0; phase = 0; hp = PHASE[0]; active = false; dead = false; rot = 0; private spinW = 0; private hurt = 0; private base = new THREE.Vector3(); private t = 0; private core: Core; private tot = PHASE.reduce((q, w) => q + w, 0);
  private shots: { m: THREE.Mesh; line: DashLine; g: THREE.Group; on: boolean; t: number; x: number; z: number; dx: number; dz: number; sp: number; tele: number }[] = [];
  private beams: { line: DashLine; m: THREE.Mesh; g: THREE.Group; on: boolean; t: number; a: number; tele: number; hot: number; w: number }[] = [];
  private drops: { m: THREE.Mesh; mk: Marker; g: THREE.Group; on: boolean; t: number; x: number; z: number; tele: number }[] = [];
  private rings: { m: THREE.Mesh; on: boolean; r: number; hit: boolean; t: number }[] = []; private sectors: { m: THREE.Mesh; t: number; i: number; on: boolean; fell: boolean }[] = []; private poufs: { m: THREE.Mesh; mk: Marker; a: number; k: number; on: boolean; r0: number; r1: number }[] = [];
  onWin: () => void = () => {}; private own: { dispose(): void }[] = [];

  constructor(private L: Level, private cx: number, private y: number, private cz: number, private R: number, private disc: THREE.Object3D) {
    const root = L.root; this.base.set(cx, y + 3.9, cz - R - 2.6); this.a.root.position.copy(this.base).y += 14; root.add(this.a.root); this.core = L.add(new Core(cx, y, cz)); this.core.onBreak = () => this.damage();
    const geo = [this.E[2].g]; const add = (g: THREE.Object3D) => { g.visible = false; root.add(g); return g; };
    for (let i = 0; i < 12; i++) { const g = new THREE.Group(); add(g); const line = new DashLine(root); line.m.position.y = y + 0.08; const m = mesh(geo[0]); g.add(m); this.shots.push({ m, line, g, on: false, t: 0, x: 0, z: 0, dx: 0, dz: 1, sp: 15, tele: 0.6 }); }
    const bg = new THREE.BoxGeometry(0.34, 0.2, 1).translate(0, 0, 0.5); this.own.push(bg); for (let i = 0; i < 9; i++) { const g = new THREE.Group(); root.add(g); g.position.set(cx, y, cz - R - 2.4); const line = new DashLine(g); line.m.position.y = 0.09; const m = new THREE.Mesh(bg, HOT); m.position.y = 0.75; m.visible = false; g.add(m); this.beams.push({ line, m, g, on: false, t: 0, a: 0, tele: 0.8, hot: 0.45, w: 0 }); }
    const dg = [this.E[0].g, F.carton(1.2, 1, 1.2, 1), this.E[1].g, F.fridge(C.sky), this.E[2].g, F.armchair(C.red), F.pan()]; for (let i = 0; i < 16; i++) { const g = new THREE.Group(); root.add(g); const m = mesh(dg[i % 7]); m.visible = false; g.add(m); this.drops.push({ m, mk: new Marker(root), g, on: false, t: 0, x: 0, z: 0, tele: 0.85 }); }
    for (let i = 0; i < 3; i++) { const g = new THREE.TorusGeometry(1, 0.05, 8, 48).rotateX(Math.PI / 2); this.own.push(g); const m = new THREE.Mesh(g, HOT); m.visible = false; root.add(m); this.rings.push({ m, on: false, r: 0, hit: false, t: 0 }); }
    for (let i = 0; i < 3; i++) { const g = new THREE.CircleGeometry(R - 0.1, 24, 0, TAU / 3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2 + (i * TAU) / 3); this.own.push(g); const m = disc.children[i] as THREE.Mesh; this.sectors.push({ m, t: 0, i, on: false, fell: false }); }
    for (let i = 0; i < 3; i++) { const m = mesh(F.pouf(0.7, [C.orange, C.pink, C.teal][i])); m.visible = false; root.add(m); this.poufs.push({ m, mk: new Marker(root), a: (i * TAU) / 3, k: 0, on: false, r0: 3, r1: 7 }); }
    L.resets.push(() => { if (this.active && !this.dead) this.restart(); }); L.tickers.push((dt) => this.tick(dt)); for (const o of this.own) L.own(o);
  }
  /** settore 0..2 in cui si trova un punto (legno, sabbia, ghiaccio) */
  sectorAt(x: number, z: number) { const a = Math.atan2(x - this.cx, z - this.cz) - this.rot; return Math.floor((((a % TAU) + TAU) % TAU) / (TAU / 3)) % 3; }
  begin() { if (this.active || this.dead) return; this.active = true; this.restart(true); }
  private hud() { G.hud.boss(PHASE.slice(this.phase + 1).reduce((q, w) => q + w, 0) + this.hp, this.tot); }
  /** A ogni fase lancia l'arredo giusto: il terzo, il secondo, il tuo peggior nemico. */
  private arm() { const g = this.E[2 - this.phase].g; for (const q of this.shots) q.m.geometry = g; }
  private restart(intro = false) { this.clear(); this.arm(); /* i bulloni già smontati restano smontati anche se muori */ this.wait = intro ? 0.2 : 1.1; this.spinW = 0; this.hud(); this.co = [() => this.p1(), () => this.p2(), () => this.p3()][this.phase](); }
  private clear() { for (const s of this.shots) { s.on = false; s.g.visible = false; s.line.set(false); } for (const b of this.beams) { b.on = false; b.line.set(false); b.m.visible = false; } for (const d of this.drops) { d.on = false; d.m.visible = false; d.mk.off(); } for (const r of this.rings) { r.on = false; r.m.visible = false; } for (const s of this.sectors) { s.on = false; s.m.position.y = 0; } for (const p of this.poufs) { p.on = false; p.m.visible = false; p.mk.off(); } this.core.off(); }

  // ── repertorio di attacchi ──
  private shot(tele = 0.62, sp = 15) { this.a.swing = 1;  const s = this.shots.find((q) => !q.on); if (!s) return; const p = G.player.pos, d = pick([0, 1, 2, 3]), E = this.R + 4, o = rand(-2.2, 2.2); s.on = true; s.t = 0; s.tele = tele; s.sp = sp; if (d < 2) { s.dx = d ? -1 : 1; s.dz = 0; s.x = this.cx - s.dx * E; s.z = clamp(p.z + o, this.cz - this.R + 1, this.cz + this.R - 1); } else { s.dx = 0; s.dz = d === 2 ? 1 : -1; s.z = this.cz - s.dz * E; s.x = clamp(p.x + o, this.cx - this.R + 1, this.cx + this.R - 1); } s.g.visible = true; s.g.position.set(s.x, this.y, s.z); s.g.rotation.y = Math.atan2(s.dx, s.dz); s.line.m.position.x = s.x; s.line.m.position.z = s.z; s.line.m.rotation.y = s.g.rotation.y; G.audio.sfx('squeak', 0.7); }
  private beam(a: number, tele = 0.85, hot = 0.45, w = 0) { const b = this.beams.find((q) => !q.on); if (!b) return; b.on = true; b.t = 0; b.a = a; b.tele = tele; b.hot = hot; b.w = w; }
  private aim() { const p = G.player.pos; return Math.atan2(p.x - this.cx, p.z - (this.cz - this.R - 2.4)); }
  private fan(n: number, sp = 0.3) { const a = this.aim(); for (let i = 0; i < n; i++) this.beam(a + (i - (n - 1) / 2) * sp); G.audio.sfx('aim'); this.a.swing = 0.6; }
  private rain(x: number, z: number, tele = 0.85) { const d = this.drops.find((q) => !q.on); if (!d) return; const r = Math.hypot(x - this.cx, z - this.cz), k = r > this.R - 0.8 ? (this.R - 0.8) / r : 1; d.on = true; d.t = 0; d.tele = tele; d.x = this.cx + (x - this.cx) * k; d.z = this.cz + (z - this.cz) * k; }
  private rainOn(n: number) { const p = G.player.pos; this.rain(p.x + G.player.vel.x * 0.25, p.z + G.player.vel.z * 0.25); for (let i = 1; i < n; i++) { const a = rand(TAU), r = rand(2, 6); this.rain(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, rand(0.8, 1.15)); } G.audio.sfx('throw'); }
  private ring() { this.a.swing = 1; const r = this.rings.find((q) => !q.on); if (!r) return; r.on = true; r.r = 0.6; r.hit = false; r.t = 0; r.m.visible = true; G.audio.sfx('charge'); }
  private sector(i: number) { const s = this.sectors[i]; s.on = true; s.t = 0; s.fell = false; G.audio.sfx('alert'); }
  private pouf(on: boolean) { for (const p of this.poufs) { p.on = on; p.k = rand(); p.m.visible = on; if (!on) p.mk.off(); } }
  private *expose(life: number): Co { const a = rand(TAU), p = G.player.pos, r = rand(2.4, this.R - 3); let x = this.cx + Math.sin(a) * r, z = this.cz + Math.cos(a) * r; if (Math.hypot(x - p.x, z - p.z) < 2) { x = this.cx * 2 - x; z = this.cz * 2 - z; } this.core.drop(x, z, life); G.hud.say(this.phase ? 'Il nucleo! SMONTA!' : 'Un Bullone Maestoso! SMONTALO!', 1.6); while (this.core.on) yield 0.1; yield 0.6; }

  private *p1(): Co { if (this.phase === 0 && this.hp === PHASE[0]) yield 0.6; for (let round = 0; ; round++) { for (let i = 0; i < 5 + round * 2; i++) { this.shot(0.66); yield Math.max(0.28, 0.46 - round * 0.06); } yield 0.9; this.fan(3); yield 1.25; this.fan(round ? 5 : 3, 0.26); yield 1.4; if (round) { for (let i = 0; i < 4; i++) this.shot(0.8, 13); yield 1.4; } yield* this.expose(6.5); } }
  private *p2(): Co { G.hud.say(T('PRATICA 2 — {n} chiede giustizia.', { n: T(this.E[1].n) }), 2.2); G.audio.sfx('gong'); this.spinW = 0.34; yield 1.2; for (let round = 0; ; round++) { const o = [0, 1, 2].sort(() => Math.random() - 0.5); for (const i of o) { this.sector(i); yield 1.0; } yield 0.9; this.ring(); yield 1.3; this.ring(); yield 1.2; if (round) { this.pouf(true); yield 2.4; this.sector(o[0]); this.sector(o[1]); yield 1.9; this.ring(); yield 1.4; } this.pouf(round > 0); yield* this.expose(7); this.pouf(false); this.spinW = -this.spinW; } }
  /** Tre bulloni, tre figure: pioggia di arredi, fari rotanti con onde d'urto, liquidazione completa. Morendo si riparte dalla figura in corso. */
  private *p3(): Co {
    G.hud.say(T('PRATICA 3 — {n}. Lo riconosce, vero?', { n: T(this.E[0].n) }), 2.4); G.audio.sfx('warhorn'); this.spinW = -0.42; yield 1;
    for (;;) {
      const fig = PHASE[2] - this.hp;
      if (fig !== 1) { for (let i = 0; i < 4; i++) { this.rainOn(3); yield 0.82; } this.fan(5, 0.34); yield 1.6; }
      if (fig >= 1) { const a = this.aim(), s = pick([-1, 1]); for (let i = 0; i < 3; i++) this.beam(a - s * 0.85 + s * i * 0.55, 1.0, 1.0, s * 0.26); yield 2.1; this.ring(); yield 1.7; if (fig === 1) { this.shot(0.85); yield 0.5; this.ring(); yield 1.7; } }
      if (fig === 2) { this.sector(this.sectorAt(G.player.pos.x, G.player.pos.z)); yield 1.8; }
      this.core.drop(this.cx + rand(-5, 5), this.cz + rand(-4, 5), 7); G.hud.say('Il nucleo! SMONTA!', 1.4); while (this.core.on) { this.shot(0.95, 12); for (let i = 0; i < 17 && this.core.on; i++) yield 0.1; } yield 0.8;
    }
  }

  private damage() {
    this.hp--; this.hurt = 1; G.audio.sfx('hurt'); G.audio.sfx('kill1'); G.hud.flash(this.hp ? '#fff' : '#ffd0c8', 220); G.cam.shake(0.8); G.game.hitstop(0.12); G.haptics.play('boss'); this.hud(); if (this.hp > 0) return;
    if (this.phase < 2) { this.phase++; this.arm(); this.clear(); this.hp = PHASE[this.phase]; this.co = null; this.wait = 1.6; G.fx.confetti(G.player.pos.x, G.player.pos.y + 1.5, G.player.pos.z, 24); const f = this.phase === 1 ? () => this.p2() : () => this.p3(); this.co = f(); this.hud(); } else this.win();
  }
  private win() {
    this.dead = true; this.clear(); this.co = null; this.spinW = 0; G.save.set('8.boss'); G.audio.music(null); G.audio.sfx('tapestop'); G.hud.boss(0, this.tot); const r = this.a.root; const self = this; G.player.safe = 9;
    G.game.run(function* () { for (let i = 0; i < 22; i++) { G.fx.boom(r.position.x + rand(-3.4, 3.4), r.position.y + rand(-2.5, 2.5), r.position.z + 1, 1.1); G.audio.sfx(i % 2 ? 'boom' : 'break', 0.7); G.cam.shake(0.4); r.rotation.z = Math.sin(i * 2) * 0.12; yield 0.13; } G.hud.flash('#fff', 900); G.audio.sfx('truckhit'); G.audio.sfx('youwin'); G.cam.shake(1); G.haptics.play('win'); for (let i = 0; i < 8; i++) { const x = rand(-7, 7), z = rand(-7, 7); G.fx.confetti(self.cx + x, self.y + 4, self.cz + z, 26); G.fx.burstStars(self.cx + x, self.y + 4, self.cz + z, 10); G.fx.bits(self.cx + x, self.y + 6, self.cz + z, [C.gold, C.metal, 0x2f8f5b], 12, 0.2); } r.visible = false; G.hud.boss(-1, 0); yield 1.4; self.onWin(); }, true);
  }
  hideForever() { this.dead = true; this.a.root.visible = false; }

  tick(dt: number) {
    this.t += dt; const P = G.player, p = P.pos; if (this.dead && !this.a.root.visible) return;
    // corpo: fluttua, guarda il giocatore, sussulta quando lo colpisci
    this.hurt = Math.max(0, this.hurt - dt * 1.6); const r = this.a.root.position; const ty = this.base.y + (this.active || this.dead ? 0 : 14) + Math.sin(this.t * 1.1) * 0.5; r.y = damp(r.y, ty, 1.6, dt); r.x = this.base.x + Math.sin(this.t * 0.5) * 2.4 + Math.sin(this.t * 60) * this.hurt * 0.5; this.a.update(dt * (1 + this.phase * 0.6), p); this.a.root.scale.setScalar(1.5 * (1 + this.hurt * 0.1)); if (this.phase === 2 && Math.random() < dt * 6) G.fx.flame(r.x + rand(-2, 2), r.y + rand(-1, 2), r.z, 1, 0.4);
    const w = this.L.spin; if (w) { w.w = damp(w.w, this.spinW, 1.2, dt); this.rot += w.w * dt; this.disc.rotation.y = this.rot; }
    if (this.active && !this.dead && P.state !== 'dead') { this.wait -= dt; if (this.wait <= 0 && this.co) { const q = this.co.next(); this.wait = q.done ? 9 : q.value; } }
    const kill = (k: 'launch' | 'squash' | 'burn' | 'stars', dx = 0, dz = 0) => P.kill(k, 'Il Reclamo', dx, dz);
    for (const s of this.shots) if (s.on) { s.t += dt; if (s.t < s.tele) { s.line.set(true, 27, s.t > s.tele - 0.2); s.m.position.x = Math.sin(s.t * 90) * 0.06; } else { s.line.set(false); s.x += s.dx * s.sp * dt; s.z += s.dz * s.sp * dt; s.g.position.set(s.x, this.y, s.z); s.m.rotation.y += dt * 12; if (P.circle(s.x, s.z, 0.38, this.y, this.y + 0.95)) kill('launch', s.dx, s.dz); if (Math.hypot(s.x - this.cx, s.z - this.cz) > this.R + 7 && s.t > s.tele + 1) { s.on = false; s.g.visible = false; } } }
    for (const b of this.beams) if (b.on) { b.t += dt; const warm = b.t < b.tele; if (!warm) b.a += b.w * dt; b.g.rotation.y = b.a; b.m.visible = true; b.m.scale.set(warm ? 0.12 + 0.1 * (b.t / b.tele) : 1 + Math.sin(b.t * 60) * 0.25, warm ? 0.3 : 1, 27); if (!warm) { if (b.t - dt < b.tele) G.audio.sfx('laser'); const x = b.g.position.x, z = b.g.position.z; if (P.seg(x, z, x + Math.sin(b.a) * 27, z + Math.cos(b.a) * 27, 0.17, this.y + 0.3, this.y + 1.1)) kill('burn', Math.sin(b.a), Math.cos(b.a)); if (b.t > b.tele + b.hot) { b.on = false; b.m.visible = false; } } }
    for (const d of this.drops) if (d.on) { d.t += dt; const k = d.t / d.tele; d.mk.set(d.x, this.y, d.z, 0.95, clamp(k, 0.1, 1)); d.m.visible = true; d.g.position.set(d.x, this.y + 14 * (1 - k * k), d.z); d.m.rotation.y = d.t * 3; if (k >= 1) { d.on = false; d.m.visible = false; d.mk.off(); if (P.circle(d.x, d.z, 0.8, this.y, this.y + 1.3)) kill('squash'); G.fx.wood(d.x, this.y + 0.4, d.z, 7); G.audio.sfx('slam', 0.6); G.cam.shake(0.14); } }
    for (const q of this.rings) if (q.on) { q.t += dt; if (q.t < 0.65) { q.r = 0.5 + Math.abs(Math.sin(q.t * 14)) * 0.7; q.m.position.set(this.cx, this.y + 0.28, this.cz); q.m.scale.set(q.r, 5, q.r); continue; } if (q.t - dt < 0.65) { q.r = 0.6; G.audio.sfx('flam'); G.cam.shake(0.25); } q.r += 6.4 * dt; q.m.position.set(this.cx, this.y + 0.28, this.cz); q.m.scale.set(q.r, 5, q.r); const d = Math.hypot(p.x - this.cx, p.z - this.cz); if (Math.abs(d - q.r) < 0.32 && p.y < this.y + 0.42) kill('launch', p.x - this.cx, p.z - this.cz); if (q.r > this.R) { q.on = false; q.m.visible = false; } }
    for (const s of this.sectors) if (s.on) { s.t += dt; s.m.position.y = s.t < 1.25 ? Math.sin(s.t * 62) * 0.035 * Math.min(1, s.t * 2) : -0.5 * Math.max(0, 1 - (s.t - 1.25) * 4); if (!s.fell && s.t > 1.25) { s.fell = true; for (let i = 0; i < 9; i++) { const a = this.rot + (s.i + rand(0.08, 0.92)) * (TAU / 3), q = rand(1.5, this.R - 1); G.fx.wood(this.cx + Math.sin(a) * q, this.y + 0.5, this.cz + Math.cos(a) * q, 6); G.fx.dust(this.cx + Math.sin(a) * q, this.y + 0.3, this.cz + Math.cos(a) * q, 4); } G.audio.sfx('slam'); G.cam.shake(0.45); } if (s.fell && s.t < 1.5 && this.sectorAt(p.x, p.z) === s.i && Math.hypot(p.x - this.cx, p.z - this.cz) < this.R) kill('squash'); if (s.t > 1.5) { s.on = false; s.m.position.y = 0; } }
    for (const q of this.poufs) if (q.on) { q.k += dt / 0.8; if (q.k >= 1) { q.k = 0; q.a += rand(0.7, 1.3); [q.r0, q.r1] = [q.r1, rand(2.4, this.R - 1.6)]; G.audio.sfx('boing', 0.4); } const a0 = q.a, a1 = q.a + 1, R = lerp(q.r0, q.r1, q.k), a = lerp(a0, a1, q.k), x = this.cx + Math.sin(a) * R, z = this.cz + Math.cos(a) * R, y = this.y + 0.6 + 4 * 1.7 * q.k * (1 - q.k); q.m.position.set(x, y, z); q.mk.set(this.cx + Math.sin(a1) * q.r1, this.y, this.cz + Math.cos(a1) * q.r1, 0.65, q.k); if (P.circle(x, z, 0.5, y - 0.6, y + 0.6)) kill('squash'); }
  }
}
