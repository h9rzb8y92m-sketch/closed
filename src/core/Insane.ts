// Modalità INSANE: stesso negozio, nessuna misericordia. Ha un salvataggio suo.
//  · ogni urto è un ragdoll e stare in piedi richiede equilibrio (vedi Player.balance)
//  · gli ostacoli sono quelli della zona, ma di turno doppio: più svelti, con la portata più lunga, si ricaricano subito e ce ne sono di più (vedi Kit e Dresser)
//  · i troll insistono: chi ha appena vinto resta cattivo, chi viene schivato chiama un collega, gli innocenti si stancano presto di esserlo
//  · un numeretto su due è esaurito; i propri resi restano per terra, e ci si inciampa
//  · ogni tanto è ORA DI PUNTA: per qualche secondo tutto ciò che è vicino accelera. In alternanza, un guasto tipico del reparto
//  · più si muore nello stesso punto, più la musica corre
import * as THREE from 'three';
import { G } from './ctx';
import { Shape, mesh } from '../graphics/Shape';
import type { Hero } from '../graphics/Hero';
import type { Trap } from '../entities/Traps';
import { clamp, pick, rand } from './util';

export const insane = () => !!G.save?.d.insane;
/** mobili che si possono aizzare senza togliere la terra sotto i piedi */ const biter = (t: Trap) => !t.dead && !t.ground && t.odds > 0 && t.odds < 1;
type Id = 'punta' | 'vento' | 'specchio' | 'cera' | 'buio' | 'terremoto';
const EV: Record<Id, [number, string]> = {
  punta: [6.5, 'Ora di punta. I mobili hanno fretta. Lei è in mezzo.'],
  vento: [3.6, 'Aria condizionata al massimo. L’ha chiesta un divano.'], specchio: [6.5, 'Comandi in manutenzione. Destra e sinistra torneranno presto.'], cera: [6, 'Cera fresca. Ovunque. Da adesso.'],
  buio: [4.5, 'Risparmio energetico. Le trappole ci vedono lo stesso.'], terremoto: [3, 'Al piano di sopra stanno spostando un armadio. Da soli.'],
};
/** i guasti che hanno senso in ogni reparto */
const LOCAL: Record<number, Id[]> = { 1: ['buio', 'terremoto'], 2: ['vento'], 3: ['terremoto'], 4: ['cera'], 5: ['specchio', 'buio'], 6: ['terremoto'], 7: ['cera', 'specchio'], 8: ['vento', 'buio'] };

export class Insane {
  private dead: { m: THREE.Mesh; x: number; y: number; z: number }[] = []; private trip = 0; private wait = 14; private ev: { id: Id; t: number; T: number; a: number } | null = null; private n = 0; private again = 0; private ice: ((x: number, z: number) => boolean) | null = null;
  /** luce che resta, 0..1 */ light = 1; /** quanto corre il reparto: sale nell'ora di punta */ haste = 1; /** presa: 1 all'inizio di un tratto, cala a ogni reso preso lì; dopo una ventina il reparto va a velocità normale */ get grip() { return Math.max(0, 1 - Math.max(0, G.game.stuck - 4) / 16); }
  enter() { this.stop(); this.dead = []; this.n = 0; this.wait = rand(9, 14); this.light = 1; G.audio.rush = 1; document.body.classList.toggle('insane', insane()); }
  newLife() { this.stop(); this.wait = Math.max(this.wait, 5); }
  private stop() { if (this.ev?.id === 'cera' && G.level) G.level.iceFn = this.ice; this.ev = null; this.haste = 1; G.input.mirror = false; document.body.classList.remove('is-mirror', 'is-rush'); }

  /** Il corpo, una volta fermo, diventa arredo. Al massimo sei: poi passa il personale. */
  litter(h: Hero) {
    if (!G.level || G.level.id > 60) return; h.root.updateMatrixWorld(true); const s = new Shape(); h.body.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.visible && m.geometry.attributes.tx) s.merge(m.geometry, m.matrixWorld); }); if (s.empty) return;
    const m = mesh(s.build()); G.level.root.add(m); const p = h.root.position; this.dead.push({ m, x: p.x, y: p.y, z: p.z }); if (this.dead.length > 6) { const o = this.dead.shift()!; o.m.removeFromParent(); o.m.geometry.dispose(); }
  }

  step(dt: number) {
    if (!insane()) return; const P = G.player, L = G.level; this.light += ((this.ev?.id === 'buio' ? 0.07 : 1) - this.light) * Math.min(1, dt * 7); G.audio.rush = 1 + Math.min(0.4, G.game.deathsHere * 0.02); this.again -= dt; if (P.state !== 'alive' || G.game.state !== 'play') return;
    this.trip -= dt; if (this.trip < 0 && P.onGround && !P.limp && Math.hypot(P.vel.x, P.vel.z) > 2.6) for (const q of this.dead) if (Math.abs(q.y - P.pos.y) < 0.7 && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 0.55) { this.trip = 2.4; P.tumble(P.vel.x * 1.6, 4.2, P.vel.z * 1.6, 8); G.audio.sfx('bonk'); if (Math.random() < 0.5) G.hud.say('È inciampato in se stesso. Di nuovo.', 2.4); break; }
    if (this.ev) { this.during(dt); return; } if (L.id > 8 || L.hold || L.bossRef || P.sheltered || G.game.ending) return; if ((this.wait -= dt) > 0) return;
    const own = LOCAL[L.id], id: Id = own && this.n++ % 2 ? pick(own) : 'punta', [T, say] = EV[id]; this.ev = { id, t: 0, T, a: Math.random() < 0.5 ? -1 : 1 }; G.regia.say(say, 3); this.wait = rand(9, 15);
    if (id === 'punta') { this.haste = 1.25; document.body.classList.add('is-rush'); G.audio.sfx('alarm', 0.7); for (const t of L.traps) if (biter(t) && Math.hypot(t.hx - P.pos.x, t.hz - P.pos.z) < 14) { t.giggle = 0.9; if (Math.random() < 0.6 * this.grip) t.evil = true; } }
    if (id === 'specchio') { G.input.mirror = true; document.body.classList.add('is-mirror'); G.audio.sfx('tapestop'); } if (id === 'cera') { this.ice = L.iceFn; L.iceFn = () => true; G.audio.sfx('fwip'); } if (id === 'buio') G.audio.sfx('neon'); if (id === 'vento') G.audio.sfx('vento'); if (id === 'terremoto') { G.audio.sfx('rumble'); for (const t of L.traps) if (!t.dead) t.giggle = 1.4; }
  }
  private during(dt: number) {
    const e = this.ev!, P = G.player, k = Math.sin(clamp(e.t / e.T, 0, 1) * Math.PI); e.t += dt;
    if (e.id === 'vento' && !P.sheltered) { P.vel.x += e.a * k * (P.onGround ? 24 : 15) * dt; if (P.limp) P.doll.hit(e.a * k * 0.35, 0, 0); if (Math.random() < dt * 26) G.fx.bits(P.pos.x - e.a * rand(3, 7), P.pos.y + rand(0.3, 2.4), P.pos.z + rand(-4, 4), [0xffffff, 0xcfe6ff], 1, 0.06, 1, 0.5); }
    if (e.id === 'terremoto') { G.cam.shake(dt * 2.6 * k); if (P.onGround) P.wob += dt * 0.62 * k; }
    if (e.t > e.T) this.stop();
  }
  /** Schivato? Non è finita: il collega più vicino prende il suo posto, subito. */
  dodged(by: Trap) {
    if (!insane() || this.again > 0 || G.game.stuck > 12) return; const p = G.player, d = (t: Trap) => Math.hypot(t.hx - p.pos.x, t.hz - p.pos.z), a = G.level.traps.filter((t) => t !== by && biter(t) && t.st === 0 && Math.abs(t.y - p.pos.y) < 1.5 && d(t) < 8).sort((x, y) => d(x) - d(y))[0]; if (!a) return; this.again = 2.2; a.evil = true; a.giggle = 0.4; G.audio.sfx('growl', 0.6); if (a.poke && d(a) < 4.5) { a.st = 1; a.tm = 0; }
  }
  private flipT = 0;
  /** Pallone contro cliente: vince la gomma. Restituisce la direzione in cui è volato. */
  flip(x: number, z: number, v: THREE.Vector3 | null = null) {
    const P = G.player; let dx = P.pos.x - x, dz = P.pos.z - z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (v) { v.x = -dx * 7; v.z = -dz * 7; v.y = Math.max(v.y, 5); } if (G.level.time - this.flipT < 0.12 && G.level.time >= this.flipT) return; this.flipT = G.level.time; if (P.sheltered || P.safe > 0) return;
    P.tumble(dx * rand(8, 11), rand(5, 7.5), dz * rand(8, 11), 8); G.audio.sfx('pallone'); G.cam.shake(0.35); G.fx.burstStars(P.pos.x, P.pos.y + 0.9, P.pos.z, 6); G.game.hitstop(0.05);
  }
}
