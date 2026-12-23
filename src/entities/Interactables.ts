// Oggetti con cui si interagisce: eliminacode, cartelli, bauli, attrezzi da raccogliere, cancelli, totem del gradimento.
import * as THREE from 'three';
import { G } from '../core/ctx';
import { insane } from '../core/Insane';
import { F, C } from '../graphics/MeshFactory';
import { mesh, Shape } from '../graphics/Shape';
import { HATS } from '../graphics/Hero';
import { T } from '../core/i18n';
import { damp, smooth } from '../core/util';
import type { Solid } from '../levels/LevelBuilder';

export abstract class Item {
  root = new THREE.Group(); r = 1.45; enabled = true;
  constructor(public x: number, public y: number, public z: number) { this.root.position.set(x, y, z); }
  /** etichetta del pulsante contestuale, o null se non interagibile */
  prompt(): string | null { return null; }
  use() { /* definito dalle sottoclassi */ }
  tick(_dt: number) { /* idem */ }
  dist() { const p = G.player.pos; return Math.abs(p.y - this.y) > 1.6 ? 99 : Math.hypot(p.x - this.x, p.z - this.z); }
}
const add = (o: Item, g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { const m = mesh(g); m.position.set(x, y, z); o.root.add(m); return m; };

/** Checkpoint: eliminacode. Stampa il numeretto e, sopra, espone l'ultima figuraccia. */
/** resi nello stesso tratto dopo i quali, in INSANE, i distributori vuoti vengono riforniti */ export const MERCY = 12;
export class Flag extends Item {
  private slip: THREE.Mesh; private spin = 0; active = false; index = 0; private told = false; /** in INSANE un distributore su due è vuoto, finché la Direzione non si impietosisce */ get out() { return insane() && !this.active && G.game.stuck < MERCY && this.index % 2 === 1 && this.index < G.level.flags.length - 1; } private spots: { x: number; y: number; z: number }[] = []; private dash = 0; private solid!: Solid;
  /** Numeretto timido: scappa di posto in posto finché non si stufa. L'ultimo posto è quello scritto nella pianta. */
  flee(p: { x: number; y: number; z: number }[]) { this.spots = [...p, { x: this.x, y: this.y, z: this.z }]; this.move(this.spots[0]); return this; }
  private move(p: { x: number; z: number }) { const dx = this.sx - this.x, dz = this.sz - this.z; this.x = p.x; this.z = p.z; this.sx = p.x + dx; this.sz = p.z + dz; Object.assign(this.solid, { x0: p.x - 0.3, x1: p.x + 0.3, z0: p.z - 0.25, z1: p.z + 0.25 }); this.root.position.set(p.x, this.y, p.z); }
  constructor(x: number, y: number, z: number, public sx: number, public sz: number, public a = 0) {
    super(x, y, z); add(this, F.ticket()); this.slip = add(this, F.slip(), 0, 0.9, 0.22); this.slip.visible = false; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75), new THREE.MeshBasicMaterial({ map: G.regia.tex })); m.position.set(0, 1.98, 0.03); m.rotation.x = -0.3; this.root.add(m); const f = add(this, new Shape().box(1.12, 0.87, 0.06, C.walnut, 0, -0.435, -0.04).box(0.06, 0.5, 0.05, C.greyL, 0, -0.8, -0.05).build(), 0, 1.98, 0); f.rotation.x = -0.3; G.level.own(m.geometry); G.level.own(m.material as THREE.Material); G.level.own(f.geometry);
    this.solid = { x0: x - 0.3, z0: z - 0.25, x1: x + 0.3, z1: z + 0.25, y0: y, y1: y + 1.5, on: true, tag: 'prop' }; G.level.dyn.push(this.solid);
  }
  tick(dt: number) {
    if (this.spots.length > 1 && !this.active) { const P = G.player.pos; if (this.dash > 0) { this.dash = Math.max(0, this.dash - dt * 2.6); const a = this.spots[0], b = this.spots[1], k = 1 - this.dash; this.root.position.set(a.x + (b.x - a.x) * k, this.y + Math.abs(Math.sin(k * Math.PI * 3)) * 0.5, a.z + (b.z - a.z) * k); this.root.rotation.z = Math.sin(k * 30) * 0.12; if (this.dash === 0) { this.spots.shift(); this.move(this.spots[0]); this.root.rotation.z = 0; G.hud.say(this.spots.length > 1 ? 'Il numeretto preferisce non essere preso.' : 'Va bene, va bene. Lo prenda.', 2.4); } } else if (Math.hypot(P.x - this.x, P.z - this.z) < 3.4 && G.player.state === 'alive') { this.dash = 1; G.audio.sfx('squeak'); G.audio.sfx('step'); } return; }
    if (this.out !== (this.root.rotation.z === 0.16)) this.root.rotation.z = this.out ? 0.16 : 0; this.spin = Math.max(0, this.spin - dt); this.slip.visible = this.active; this.slip.position.y = 1.55 + smooth(1 - this.spin) * 0.95 + Math.sin(G.level.time * 3) * 0.04; this.slip.position.z = 0.25; this.slip.rotation.y = smooth(this.spin) * Math.PI * 4 + Math.sin(G.level.time * 1.6) * 0.4;
    if (G.player.state === 'alive' && !this.active && Math.abs(G.player.pos.y - this.y) < 1.6 && Math.min(this.dist(), Math.hypot(G.player.pos.x - this.sx, G.player.pos.z - this.sz)) < 2.4) { if (this.out) { if (!this.told) { this.told = true; G.audio.sfx('locked'); G.hud.say('Numeretti esauriti. Riprovi al prossimo distributore. Se ci arriva.', 3); } } else G.game.checkpoint(this); }
  }
  raise() { this.spin = 1; G.fx.confetti(this.x, this.y + 1.7, this.z); G.audio.sfx('checkpoint'); G.haptics.play('checkpoint'); }
}

export class Sign extends Item {
  constructor(x: number, y: number, z: number, private text: string, a = 0, private title = 'AVVISO ALLA CLIENTELA', c = C.cream) { super(x, y, z); add(this, F.signPost(c)); this.root.rotation.y = a; G.level.addSolid({ x0: x - 0.45, z0: z - 0.16, x1: x + 0.45, z1: z + 0.16, y0: y, y1: y + 1.3, on: true, tag: 'sign' }); }
  prompt() { return 'Leggi'; }
  private reads = 0;
  use() { this.reads++; G.hud.dialog(this.reads === 3 ? 'L’ha già letto due volte.\n\nLe piaccio?' : this.reads === 5 ? 'Va bene, glielo dico: dietro l’angolo c’è un mobile.\n\nÈ un mobilificio.' : this.text, this.title); G.audio.sfx('paper'); }
}

/** Punto parlante senza modello (poster, oggetti di scena). */
export class Talk extends Item {
  constructor(x: number, y: number, z: number, private label: string, private fn: () => void, r = 1.5) { super(x, y, z); this.r = r; }
  prompt() { return this.label; } use() { this.fn(); }
}

export class Chest extends Item {
  private lid: THREE.Mesh; opened = false; private k = 0; locked = false; private glow: THREE.Mesh;
  constructor(x: number, y: number, z: number, private hat: string, a = 0, private onOpen?: () => void) {
    super(x, y, z); add(this, F.chestBase()); this.lid = add(this, F.chestLid(), 0, 0.55, -0.42); this.root.rotation.y = a; this.opened = G.save.hasHat(hat); this.k = this.opened ? 1 : 0;
    this.glow = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 16, 1, true).translate(0, 1.6, 0).rotateX(Math.PI).translate(0, 3.4, 0), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); this.root.add(this.glow); this.glow.visible = false; G.level.own(this.glow.geometry); G.level.own(this.glow.material as THREE.Material);
    G.level.addSolid({ x0: x - 0.6, z0: z - 0.42, x1: x + 0.6, z1: z + 0.42, y0: y, y1: y + 0.8, on: true, tag: 'chest' });
  }
  prompt() { return this.opened || this.locked ? null : 'Apri'; }
  tick(dt: number) { this.k = damp(this.k, this.opened ? 1 : 0, 9, dt); const j = !this.opened && !this.locked ? Math.max(0, Math.sin(G.level.time * 2.2) - 0.9) * 0.6 : 0; this.lid.rotation.x = -1.9 * this.k - j; this.glow.visible = this.k > 0.1 && this.k < 0.985; if (!this.opened && !this.locked && Math.random() < dt * 1.5) G.fx.spark(this.x, this.y + 0.9, this.z, 1, 0xffe27a); }
  use() {
    if (this.opened || this.locked) return; this.opened = true; const h = HATS.find((q) => q.id === this.hat)!; G.audio.sfx('chest'); G.fx.confetti(this.x, this.y + 1, this.z, 34);
    if (!G.save.hasHat(h.id)) G.save.d.hats.push(h.id); G.save.d.hat = h.id; G.save.write(); G.player.refreshLook();
    G.game.found(T('Hai trovato: {n}!', { n: T(h.name) }), h.desc, null, () => this.onOpen?.());
  }
}

/** Oggetto che ruota e si raccoglie al contatto. */
export class Pickup extends Item {
  private m: THREE.Mesh; private t = Math.random() * 6; private taken = false;
  constructor(x: number, y: number, z: number, g: THREE.BufferGeometry, private flag: string, private fn: () => void, s = 1) { super(x, y, z); this.m = add(this, g, 0, 0.7, 0); this.m.scale.setScalar(s); if (G.save.has(flag)) { this.taken = true; this.root.visible = false; } }
  tick(dt: number) { if (this.taken) return; this.t += dt; this.m.rotation.y = this.t * 2.4; this.m.position.y = 0.72 + Math.sin(this.t * 3) * 0.1; if (Math.random() < dt * 2.5) G.fx.spark(this.x, this.y + 0.9, this.z, 1); if (G.player.state === 'alive' && this.dist() < 0.95) { this.taken = true; this.root.visible = false; G.save.set(this.flag); G.fx.burstStars(this.x, this.y + 0.9, this.z, 12); this.fn(); } }
}

/** Cancello a scomparsa usato dalle arene. */
export class Gate extends Item {
  private m: THREE.Mesh; private sol: Solid; private k = 0; up = false;
  constructor(x: number, y: number, z: number, w: number, along: 'x' | 'z' = 'x') { super(x, y, z); this.m = add(this, new Shape().merge(F.fence(w), new THREE.Matrix4()).box(w, 0.2, 0.16, C.red, 0, 1.0, 0).build()); G.level.own(this.m.geometry); this.root.rotation.y = along === 'z' ? Math.PI / 2 : 0; const z2 = along === 'z'; this.sol = { x0: x - (z2 ? 0.15 : w / 2), x1: x + (z2 ? 0.15 : w / 2), z0: z - (z2 ? w / 2 : 0.15), z1: z + (z2 ? w / 2 : 0.15), y0: y, y1: y + 5, on: false }; G.level.dyn.push(this.sol); this.set(false, true); }
  set(up: boolean, snap = false) { if (up !== this.up && !snap) { G.audio.sfx('gate'); G.fx.dust(this.x, this.y + 0.2, this.z, 6); } this.up = up; this.sol.on = up; if (snap) this.k = up ? 1 : 0; }
  tick(dt: number) { this.k = damp(this.k, this.up ? 1 : 0, 14, dt); this.m.position.y = -1.35 * (1 - this.k); this.m.visible = this.k > 0.03; }
}

/** Totem del gradimento: un sondaggio che accetta solo complimenti. */
export class Kiosk extends Item {
  private done = false; private face: THREE.Mesh;
  constructor(x: number, y: number, z: number, a = 0, private set = 'a') { super(x, y, z); this.r = 1.7; add(this, F.kiosk()); this.face = add(this, F.smile(), 0, 2.0, 0); this.root.rotation.y = a; G.level.addSolid({ x0: x - 0.4, z0: z - 0.35, x1: x + 0.4, z1: z + 0.35, y0: y, y1: y + 1.6, on: true, tag: 'prop' }); }
  prompt() { return this.done ? null : 'Giudica'; }
  tick() { const t = G.level.time; this.face.rotation.y = Math.sin(t * 1.3) * 0.5; this.face.position.y = 2.0 + Math.sin(t * 2.4) * 0.06; }
  use() { G.hud.survey(this.set, () => { this.done = true; }); }
}
