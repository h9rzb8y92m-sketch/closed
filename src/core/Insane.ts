// Modalità INSANE: stesso negozio, nessuna misericordia. Ha un salvataggio suo.
//  · ogni urto è un ragdoll, i palloni sono flipper, stare in piedi richiede equilibrio (vedi Player.balance)
//  · mobili più svelti e quasi tutti cattivi, un numeretto su due è esaurito
//  · i propri resi restano per terra, e ci si inciampa
//  · ogni tanto la Direzione cambia una regola: vento, comandi in manutenzione, cera, buio, terremoto, pioggia di palloni
//  · più si muore nello stesso punto, più la musica corre
import * as THREE from 'three';
import { G } from './ctx';
import { F } from '../graphics/MeshFactory';
import { Shape, mesh } from '../graphics/Shape';
import type { Hero } from '../graphics/Hero';
import { clamp, rand } from './util';

export const insane = () => !!G.save?.d.insane;
type Id = 'vento' | 'specchio' | 'cera' | 'buio' | 'terremoto' | 'pioggia';
const EV: Record<Id, [number, string]> = {
  vento: [3.6, 'Aria condizionata al massimo. L’ha chiesta un divano.'], specchio: [6.5, 'Comandi in manutenzione. Destra e sinistra torneranno presto.'], cera: [6, 'Cera fresca. Ovunque. Da adesso.'],
  buio: [4.5, 'Risparmio energetico. Le trappole ci vedono lo stesso.'], terremoto: [3, 'Al piano di sopra stanno spostando un armadio. Da soli.'], pioggia: [5.5, 'Saldi sui palloni. Dall’alto.'],
};
interface Ball { m: THREE.Mesh; v: THREE.Vector3; r: number; t: number }

export class Insane {
  private dead: { m: THREE.Mesh; x: number; y: number; z: number }[] = []; private trip = 0; private wait = 14; private ev: { id: Id; t: number; T: number; a: number } | null = null; private bag: Id[] = []; private balls: Ball[] = []; private rain = 0; private ice: ((x: number, z: number) => boolean) | null = null;
  /** luce che resta, 0..1 */ light = 1;
  enter() { this.stop(); for (const b of this.balls) b.m.removeFromParent(); this.balls = []; this.dead = []; this.wait = rand(11, 17); this.light = 1; G.audio.rush = 1; document.body.classList.toggle('insane', insane()); }
  newLife() { this.stop(); this.wait = Math.max(this.wait, 5); for (const b of this.balls) b.t = 99; }
  private stop() { if (this.ev?.id === 'cera' && G.level) G.level.iceFn = this.ice; this.ev = null; G.input.mirror = false; document.body.classList.remove('is-mirror'); }

  /** Il corpo, una volta fermo, diventa arredo. Al massimo sei: poi passa il personale. */
  litter(h: Hero) {
    if (!G.level || G.level.id > 60) return; h.root.updateMatrixWorld(true); const s = new Shape(); h.body.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.visible && m.geometry.attributes.tx) s.merge(m.geometry, m.matrixWorld); }); if (s.empty) return;
    const m = mesh(s.build()); G.level.root.add(m); const p = h.root.position; this.dead.push({ m, x: p.x, y: p.y, z: p.z }); if (this.dead.length > 6) { const o = this.dead.shift()!; o.m.removeFromParent(); o.m.geometry.dispose(); }
  }

  step(dt: number) {
    if (!insane()) return; const P = G.player, L = G.level; this.light += ((this.ev?.id === 'buio' ? 0.07 : 1) - this.light) * Math.min(1, dt * 7); G.audio.rush = 1 + Math.min(0.4, G.game.deathsHere * 0.02); this.roll(dt); if (P.state !== 'alive' || G.game.state !== 'play') return;
    this.trip -= dt; if (this.trip < 0 && P.onGround && !P.limp && Math.hypot(P.vel.x, P.vel.z) > 2.6) for (const q of this.dead) if (Math.abs(q.y - P.pos.y) < 0.7 && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 0.55) { this.trip = 2.4; P.tumble(P.vel.x * 1.6, 4.2, P.vel.z * 1.6, 8); G.audio.sfx('bonk'); if (Math.random() < 0.5) G.hud.say('È inciampato in se stesso. Di nuovo.', 2.4); break; }
    if (this.ev) { this.during(dt); return; } if (L.hold || L.bossRef || P.sheltered || G.game.ending) return; if ((this.wait -= dt) > 0) return;
    if (!this.bag.length) this.bag = (Object.keys(EV) as Id[]).sort(() => Math.random() - 0.5); const id = this.bag.pop()!, [T, say] = EV[id]; this.ev = { id, t: 0, T, a: Math.random() < 0.5 ? -1 : 1 }; G.regia.say(say, 3); this.wait = rand(13, 22);
    if (id === 'specchio') { G.input.mirror = true; document.body.classList.add('is-mirror'); G.audio.sfx('tapestop'); } if (id === 'cera') { this.ice = L.iceFn; L.iceFn = () => true; G.audio.sfx('fwip'); } if (id === 'buio') G.audio.sfx('neon'); if (id === 'vento') G.audio.sfx('vento'); if (id === 'terremoto') { G.audio.sfx('rumble'); for (const t of L.traps) if (!t.dead) t.giggle = 1.4; } if (id === 'pioggia') this.rain = 12;
  }
  private during(dt: number) {
    const e = this.ev!, P = G.player, k = Math.sin(clamp(e.t / e.T, 0, 1) * Math.PI); e.t += dt;
    if (e.id === 'vento' && !P.sheltered) { P.vel.x += e.a * k * (P.onGround ? 24 : 15) * dt; if (P.limp) P.doll.hit(e.a * k * 0.35, 0, 0); if (Math.random() < dt * 26) G.fx.bits(P.pos.x - e.a * rand(3, 7), P.pos.y + rand(0.3, 2.4), P.pos.z + rand(-4, 4), [0xffffff, 0xcfe6ff], 1, 0.06, 1, 0.5); }
    if (e.id === 'terremoto') { G.cam.shake(dt * 2.6 * k); if (P.onGround) P.wob += dt * 0.62 * k; }
    if (e.id === 'pioggia' && this.rain > 0 && Math.random() < dt * 4) { this.rain--; const r = rand(0.4, 0.75), m = mesh(F.beachBall(r)); m.position.set(P.pos.x + P.vel.x * 0.7 + rand(-3.5, 3.5), P.pos.y + 8, P.pos.z + P.vel.z * 0.7 + rand(-3, 3)); G.level.root.add(m); this.balls.push({ m, r, t: 0, v: new THREE.Vector3(rand(-1.5, 1.5), -2, rand(-1.5, 1.5)) }); }
    if (e.t > e.T) this.stop();
  }
  private roll(dt: number) {
    const P = G.player; for (let i = this.balls.length - 1; i >= 0; i--) { const b = this.balls[i], p = b.m.position; b.t += dt; b.v.y -= 19 * dt; p.addScaledVector(b.v, dt); b.m.rotation.x += b.v.z * dt; b.m.rotation.z -= b.v.x * dt; const f = G.level.floorAt(p.x, p.z, p.y + 0.4); if (p.y - b.r < f && b.v.y < 0) { p.y = f + b.r; b.v.y = Math.abs(b.v.y) * 0.8; G.audio.sfx('boing', 0.3); } if (P.circle(p.x, p.z, b.r * 0.8, p.y - b.r, p.y + b.r)) this.flip(p.x, p.z, b.v); if (b.t > 6) b.m.scale.multiplyScalar(1 - Math.min(1, dt * 9)); if (b.t > 6.6 || p.y < G.level.killY - 6) { b.m.removeFromParent(); this.balls.splice(i, 1); } }
  }
  private flipT = 0;
  /** Pallone contro cliente: vince la gomma. Restituisce la direzione in cui è volato. */
  flip(x: number, z: number, v: THREE.Vector3 | null = null) {
    const P = G.player; let dx = P.pos.x - x, dz = P.pos.z - z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (v) { v.x = -dx * 7; v.z = -dz * 7; v.y = Math.max(v.y, 5); } if (G.level.time - this.flipT < 0.12 && G.level.time >= this.flipT) return; this.flipT = G.level.time; if (P.sheltered || P.safe > 0) return;
    P.tumble(dx * rand(12, 17), rand(7, 10.5), dz * rand(12, 17), 9); G.audio.sfx('pallone'); G.cam.shake(0.35); G.fx.burstStars(P.pos.x, P.pos.y + 0.9, P.pos.z, 6); G.game.hitstop(0.05);
  }
}
