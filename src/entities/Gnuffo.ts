// Gnuffo: un pouf che si affeziona. Un compagno di viaggio, un sacrificio, una lapide. E una carriera brillante in Direzione.
import * as THREE from 'three';
import { G } from '../core/ctx';
import { C, F } from '../graphics/MeshFactory';
import { Shape, mesh } from '../graphics/Shape';
import { angDiff, clamp, inRect, rand } from '../core/util';
import { T } from '../core/i18n';
import { textPanel } from '../levels/LevelBuilder';

const hhmm = (t: number) => { const d = new Date(t || Date.now()); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
type Mode = 'ghost' | 'off' | 'wait' | 'follow' | 'scene' | 'desk' | 'stand';

export class Gnuffo {
  private root = new THREE.Group(); private body: THREE.Mesh | null = null; private tie: THREE.Mesh | null = null; private mode: Mode = 'off'; private trail: THREE.Vector3[] = []; private t = 0; private hop = 0; private face = 0; private idle = 0; private bits: THREE.Object3D[] = []; private gi = 0; private gn = 0; private veil: THREE.MeshLambertMaterial | null = null;
  get haunting() { return this.mode === 'ghost'; }
  private build(agent = false) {
    this.root.clear(); const s = new Shape(); s.mat = 'plush'; s.ball(0.42, 0xf2a0b4, 0, 0.34, 0, { s: [1, 0.78, 1], seg: 16 }).torus(0.4, 0.045, 0xd97a94, 0, 0.34, 0, { rx: Math.PI / 2, seg: 18 }).ball(0.06, 0xd97a94, 0, 0.68, 0, { seg: 8 }); for (const k of [-1, 1]) { s.ball(0.095, C.white, k * 0.14, 0.42, 0.35, { g: 0.6, seg: 10, t: 'plastic' }).ball(0.052, C.black, k * 0.13, 0.42, 0.43, { seg: 8, t: 'plastic' }).ball(0.018, C.white, k * 0.13 + 0.02, 0.445, 0.475, { g: 1, seg: 6 }).cyl(0.07, 0.08, 0.08, C.woodD, k * 0.2, 0, 0.12, { seg: 8 }).cyl(0.07, 0.08, 0.08, C.woodD, k * 0.2, 0, -0.16, { seg: 8 }); } s.ball(0.045, 0xc9566f, 0, 0.29, 0.405, { s: [1.5, 0.7, 0.6], seg: 8 });
    this.body = mesh(s.build()); this.root.add(this.body); this.tie = null; if (agent) { const q = new Shape(); for (const k of [-1, 1]) q.box(0.21, 0.13, 0.05, 0x17171d, k * 0.13, 0.37, 0.43, { b: 0.02 }); q.box(0.08, 0.03, 0.04, 0x17171d, 0, 0.43, 0.44).box(0.1, 0.26, 0.03, C.red, 0, 0.02, 0.42, { b: 0.01 }).box(0.13, 0.07, 0.05, C.red, 0, 0.26, 0.42, { b: 0.02 }); this.tie = mesh(q.build()); this.root.add(this.tie); } G.game.scene.add(this.root); this.root.visible = true; this.root.scale.setScalar(1); this.root.rotation.set(0, 0, 0);
  }
  private at(p: { x: number; y: number; z: number }) { this.root.position.set(p.x, p.y, p.z); this.trail = []; }
  private off() { this.mode = 'off'; this.root.removeFromParent(); this.body?.geometry.dispose(); this.tie?.geometry.dispose(); this.body = this.tie = null; for (const b of this.bits) b.removeFromParent(); this.bits = []; }
  /** Nuovo reparto: decide in che punto della storia siamo. */
  enter() {
    this.off(); if (G.game.silent && !G.game.frozen) return; const s = G.save, g = G.level.gn; if (G.level.id === 1) { if (s.has('g.dead')) this.tomb(); else if (g.meet) { this.build(); this.at(g.meet); if (s.has('g.met') && s.d.flag > 1) { this.mode = 'follow'; this.home(); } else this.mode = 'wait'; } }
    else if (G.level.gn.ghost && s.has('g.dead')) { this.gn = 0; this.haunt(); }
    else if (G.level.id === 9 && g.stand && s.has('g.agent')) { this.build(); this.at(g.stand); this.mode = 'stand'; this.face = Math.PI / 2 * -1; const p = textPanel('1 €', 0.7, 0.34, { bg: '#ffcc3d', fg: '#c3171d' }); p.mesh.position.set(g.stand.x, g.stand.y + 1.15, g.stand.z); p.mesh.rotation.x = -0.5; G.level.root.add(p.mesh); G.level.own(p); this.bits.push(p.mesh); }
  }
  /** Fantasma: la prima volta porta fuori strada, la seconda proprio dove serviva. */
  private haunt() { const g = G.level.gn.ghost; if (!g) return; this.build(); this.veil ??= new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.5, emissive: 0x7a4a68, depthWrite: false }); this.body!.material = this.veil; this.body!.castShadow = false; this.gi = 0; this.at(g[this.gn % 2][0]); this.mode = 'ghost'; }
  /** Dopo una morte aspetta accanto al numeretto. */
  home() { if (G.level.gn.ghost && G.save.has('g.dead') && this.gn < 2 && this.mode === 'off') this.haunt(); if (this.mode !== 'follow') return; const p = G.player.pos; this.at({ x: p.x - 1, y: p.y, z: p.z + 0.5 }); }
  private tomb() { const g = G.level.gn.tomb; if (!g) return; const q = G.save.d.gn, m = mesh(F.tomb()), p = textPanel(['GNUFFO', `${hhmm(q[0])} – ${hhmm(q[1])}`, 'Pouf. Amico.'], 0.78, 0.62, { bg: 'none', fg: '#35251b', size: 0.17 }); m.position.set(g.x, g.y, g.z); G.level.root.add(m); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); p.mesh.position.set(g.x, g.y + 0.62, g.z + m.geometry.boundingBox!.max.z + 0.02); G.level.root.add(p.mesh); G.level.own(p); }
  /** Seduto alla scrivania del capo, con la cravatta. */
  boss() { const g = G.level.gn.desk; if (!g || !G.save.has('g.dead')) return; this.build(true); this.at({ ...g, y: g.y + 0.62 }); this.mode = 'desk'; this.face = Math.PI; const ch = mesh(F.officeChair(C.red)); ch.position.set(g.x, g.y, g.z); ch.rotation.y = Math.PI; G.level.root.add(ch); this.bits.push(ch); const L = G.level, self = this; L.hold = true; L.leave.push(() => { G.cam.mul = 1; }); G.game.run(function* () { yield 1; G.game.focus = new THREE.Vector3(g.x, g.y + 0.3, g.z); G.cam.mul = 0.6; yield 0.6; G.audio.sfx('creak'); for (let i = 0; i <= 70; i++) { const k = i / 70, e = k * k * (3 - 2 * k); self.face = ch.rotation.y = Math.PI * (1 - e); yield 0; } yield 0.4; G.audio.sfx('squeak'); G.regia.say('Ottimo lavoro, agente GNUFFO. Nessuno sospetta mai del pouf.', 4); yield 4.2; G.hud.say('GNUFFO?!', 1.8); G.save.set('g.agent'); yield 1.2; G.game.focus = null; G.cam.mul = 1; yield 0.5; L.hold = false; }, true); }

  step(dt: number) {
    if (this.mode === 'off') return; this.t += dt; const P = G.player, r = this.root, p = r.position, dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), near = Math.abs(P.pos.y - p.y) < 2; let bob = Math.sin(this.t * 3) * 0.015, want = this.face;
    if (this.mode === 'wait') { if (near && d < 7) want = Math.atan2(dx, dz); if (near && d < 2.7 && P.state === 'alive') { this.mode = 'follow'; G.save.set('g.met'); G.save.d.gn = [Date.now(), 0]; G.audio.sfx('squeak'); this.hop = 1; G.regia.say('Un pouf l’ha adottata. Si chiama GNUFFO. Non gli dia da mangiare.', 4); } }
    else if (this.mode === 'follow') {
      const L = this.trail, e = L[L.length - 1]; if (P.state === 'alive' && P.onGround && (!e || e.distanceTo(P.pos) > 0.35)) { L.push(P.pos.clone()); if (L.length > 60) L.shift(); } if (d > 15 && L.length) { const q = L[Math.max(0, L.length - 5)]; p.copy(q); L.splice(0, L.length - 4); }
      if (d > 1.9 && L.length) { const q = L[0], ex = q.x - p.x, ez = q.z - p.z, l = Math.hypot(ex, ez), sp = clamp(d * 2.3, 3, 8.5); if (l < 0.3) L.shift(); else { const k = Math.min(1, (sp * dt) / l); p.x += ex * k; p.z += ez * k; p.y += (q.y - p.y) * Math.min(1, k * 1.5); want = Math.atan2(ex, ez); bob = Math.abs(Math.sin(this.t * 11)) * 0.26; } this.idle = 0; } else { want = Math.atan2(dx, dz); this.idle += dt; if (this.idle > 2.4) { this.idle = rand(-3, 0); this.hop = 1; G.audio.sfx('squeak', 0.5); } }
      const R = G.level.gn.die; if (R && P.state === 'alive' && !P.sheltered && inRect(P.pos.x, P.pos.z, R)) this.farewell();
    } else if (this.mode === 'desk') bob = 0;
    else if (this.mode === 'ghost') { const W = G.level.gn.ghost![this.gn % 2], q = W[this.gi], ex = q.x - p.x, ez = q.z - p.z, l = Math.hypot(ex, ez); bob = 0.45 + Math.sin(this.t * 2.2) * 0.16; if (this.veil) this.veil.opacity = 0.42 + Math.sin(this.t * 3.1) * 0.12; if (l > 0.1) { p.x += (ex / l) * Math.min(l, dt * 5.5); p.z += (ez / l) * Math.min(l, dt * 5.5); want = Math.atan2(ex, ez); } else { want = Math.atan2(dx, dz); if (near && d < (this.gi ? 2.6 : 4.4) && P.state === 'alive') { if (this.gi === 0) { G.audio.sfx('ghost'); G.hud.say(this.gn ? '…GNUFFO? Ancora tu?' : '…GNUFFO? Sei tu?', 2); } if (this.gi < W.length - 1) this.gi++; else this.lead(); } } }
    else if (this.mode === 'stand') { want = near && d < 9 ? Math.atan2(dx, dz) : this.face; if (d < 8 && this.idle === 0) { this.idle = 1; G.hud.say('Non mi venda. Ho famiglia. È lei.', 3.2); G.audio.sfx('squeak'); } if (d < 0.95) { G.save.set('g.sold'); G.fx.card(p.x, p.y + 0.6, p.z, 12); G.audio.sfx('coin'); G.hud.say('Venduto. A un euro. Contento?', 2.6); this.off(); return; } if (this.idle && P.pos.x > p.x + 1.6) { G.save.set('g.free'); this.mode = 'follow'; for (const b of this.bits) b.removeFromParent(); this.bits = []; G.audio.sfx('ability'); G.hud.say('GNUFFO viene a casa con lei.', 3); } }
    if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 2.4); bob += Math.sin(this.hop * Math.PI) * 0.5; } this.face += angDiff(this.face, want) * (1 - Math.exp(-9 * dt)); r.rotation.y = this.face; if (this.body) { this.body.position.y = bob; if (this.tie) this.tie.position.y = bob; const q = 1 + bob * 0.25; this.body.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); }
  }
  /** Fine della passeggiata col fantasma. */
  private lead() { const p = this.root.position, P = G.player; if (this.gn++ % 2 === 0) { G.regia.boo(); G.audio.sfx('laugh'); P.shove((P.pos.x - p.x) * 5, (P.pos.z - p.z) * 5, 5, 0.6); G.regia.say('Il fantasma di GNUFFO non ha il senso dell’orientamento.', 3.2); } else { G.fx.confetti(p.x, p.y + 1, p.z, 30); G.audio.sfx('fanfare'); G.regia.say('GNUFFO le voleva davvero bene. Pensi un po’.', 3.2); } G.fx.dust(p.x, p.y + 0.5, p.z, 10); this.off(); }
  /** Arriva un comodino da fuori campo. Gnuffo si butta in mezzo. */
  private farewell() {
    this.mode = 'scene'; const P = G.player, p = this.root.position, n = mesh(F.nightstand(C.white, C.red)), a = P.face + Math.PI * 0.5, sx = Math.sin(a), sz = Math.cos(a), self = this; n.position.set(P.pos.x + sx * 9, P.pos.y + 0.5, P.pos.z + sz * 9); G.level.root.add(n); P.safe = 3; G.audio.sfx('zoom'); G.audio.duck(1.6, 0.2);
    G.game.run(function* () {
      for (let i = 0; i < 48; i++) { const k = i / 47, hx = P.pos.x + sx * 1.5, hz = P.pos.z + sz * 1.5; n.position.x += (hx - n.position.x) * (k * k * 0.3); n.position.z += (hz - n.position.z) * (k * k * 0.3); n.rotation.y += 0.4; p.x += (hx - p.x) * 0.16; p.z += (hz - p.z) * 0.16; p.y = P.pos.y + Math.sin(k * Math.PI) * 0.7; if (Math.hypot(n.position.x - p.x, n.position.z - p.z) < 0.5) break; P.safe = 1.5; yield 0; }
      G.fx.boom(p.x, p.y + 0.5, p.z, 0.8); G.fx.bits(p.x, p.y + 0.6, p.z, [0xf2a0b4, C.white, C.white, 0xd97a94], 34, 0.15, 6, 6); G.fx.wood(n.position.x, p.y + 0.5, n.position.z, 14, [C.white, C.red]); G.audio.sfx('slam'); G.audio.sfx('squeak'); G.cam.shake(0.6); n.removeFromParent(); self.off(); G.save.set('g.dead'); G.save.d.gn[1] = Date.now(); G.save.write(); P.safe = 1.6; P.stun(0.5); G.audio.music(null); yield 1; G.hud.say('GNUFFO! No!', 2); yield 2.4; G.regia.say(T('GNUFFO non ce l’ha fatta. {a} – {b}.', { a: hhmm(G.save.d.gn[0]), b: hhmm(G.save.d.gn[1]) }), 4); self.tomb(); yield 3.4; G.audio.resumeTheme();
    }, true);
  }
}
