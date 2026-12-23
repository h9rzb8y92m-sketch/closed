// Attrezzi di scena per gli ammezzati: schermi che si ridisegnano, manichini che riportano indietro, timbri, cartellini sopra la testa.
import * as THREE from 'three';
import { C, G, type Kit } from './Kit';
import { Trap } from '../entities/Traps';
import { Shape, mesh } from '../graphics/Shape';
import { T } from '../core/i18n';
import { rand, smooth, type Rect } from '../core/util';

export const alive = () => G.player.state === 'alive';
export const hold = () => { const P = G.player; P.state = 'lock'; P.vel.set(0, 0, 0); };
export const kill = (kind: 'squash' | 'launch' | 'stars' | 'burn' | 'fall' | 'grab', why: string, dx = 0, dz = 0) => G.player.kill(kind, why, dx, dz);
export const FONT = '"Lilita One", "Arial Black", sans-serif';
/** Testo centrato che si restringe finché ci sta. */
export function fitText(c: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, s: number, col: string) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; do c.font = `${s}px ${FONT}`; while (c.measureText(t).width > w && (s *= 0.94) > 8); c.fillText(t, x, y); }

/** Schermo o cartello che si può ridipingere. */
export function screen(b: Kit, x: number, y: number, z: number, w: number, h: number, o: { ry?: number; rx?: number; glow?: boolean; px?: number } = {}) {
  const px = Math.min(o.px ?? 110, 640 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px); const c = cv.getContext('2d')!, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = b.L.own(new THREE.PlaneGeometry(w, h)), mt = b.L.own(o.glow === false ? new THREE.MeshLambertMaterial({ map: tex }) : new THREE.MeshBasicMaterial({ map: tex })), m = new THREE.Mesh(g, mt), p = b.P(x, z); b.L.own(tex); m.position.set(p.x, b.oy + y, p.z); m.rotation.set(o.rx ?? 0, o.ry ?? 0, 0, 'YXZ'); b.L.root.add(m);
  return { mesh: m, draw(f: (c: CanvasRenderingContext2D, w: number, h: number) => void) { c.save(); f(c, cv.width, cv.height); c.restore(); tex.needsUpdate = true; } };
}
export type Screen = ReturnType<typeof screen>;

/** Il manichino all'ordine: prende il cliente per la collottola e lo rimette dove deve stare. */
export function yanker(b: Kit) {
  const arm = mesh(b.L.own(new Shape().cyl(0.09, 0.11, 5.4, 0xefe6da, 0, 0.5, 0, { seg: 10, t: 'plastic' }).ball(0.2, 0xefe6da, 0, 0.42, 0, { seg: 12, t: 'plastic' }).box(0.12, 0.34, 0.08, 0xefe6da, -0.13, 0.12, 0, { rz: 0.4, b: 0.03, t: 'plastic' }).box(0.12, 0.34, 0.08, 0xefe6da, 0.13, 0.12, 0, { rz: -0.4, b: 0.03, t: 'plastic' }).cyl(0.17, 0.17, 0.5, C.navy, 0, 1.1, 0, { seg: 12, t: 'fabric' }).build())); arm.visible = false; b.L.root.add(arm); let busy = false; b.L.resets.push(() => { busy = false; arm.visible = false; });
  return (x: number, y: number, z: number, a: number, say: string, end?: () => void) => { const P = G.player; if (busy || P.state !== 'alive') return; busy = true; hold(); const from = P.pos.clone(); G.audio.sfx('grab'); G.hud.say(say, 2.2); P.pose = 'tumble'; P.setDisguise(false, true);
    G.game.run(function* () { arm.visible = true; for (let t = 0; t < 1; t += 1 / 42) { const k = smooth(t), h = Math.sin(Math.PI * k) * 2.6; P.pos.set(from.x + (x - from.x) * k, Math.max(y, from.y) * 0 + from.y + (y - from.y) * k + h, from.z + (z - from.z) * k); P.onGround = false; arm.position.set(P.pos.x, P.pos.y + 1.2, P.pos.z); arm.rotation.z = Math.sin(t * 30) * 0.05; yield 0; } P.place(x, y, z, a); G.audio.sfx('thud'); G.fx.dust(x, y + 0.1, z, 6); arm.visible = false; busy = false; end?.(); }); };
}

/** Cartellino attaccato sopra la testa del protagonista. */
export function tag(b: Kit, w = 0.62, h = 0.5) {
  const s = screen(b, 0, 0, 0, w, h), m = s.mesh; let on = false, spin = 0; m.visible = false; b.L.tickers.push((dt) => { const P = G.player; m.visible = on && P.state !== 'dead'; spin = Math.max(0, spin - dt); m.position.set(P.pos.x, P.pos.y + 1.95 + Math.sin(b.L.time * 3) * 0.04, P.pos.z); m.rotation.set(-0.45, smooth(spin) * Math.PI * 4, 0, 'YXZ'); });
  return { set(t: string, flip = false) { on = !!t; spin = 1; s.draw((c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); c.strokeStyle = '#e5383b'; c.lineWidth = W * 0.06; c.strokeRect(0, 0, W, H); if (flip) { c.translate(W, H); c.rotate(Math.PI); } fitText(c, t, W / 2, H * 0.54, W * 0.8, H * 0.86, '#23232d'); }); } };
}

/** Timbro gigante a ritmo. Quello rosso respinge, quello verde approva: in entrambi i casi, dall'alto. */
export class Stamp extends Trap {
  name = 'Timbro RESPINTO'; private m: THREE.Mesh; private sh: THREE.Mesh; private n = 0; private prints: { m: THREE.Mesh; t: number }[] = [];
  constructor(x: number, y: number, z: number, private o: { w: number; d: number; period: number; phase: number; ok?: boolean; drift?: number }) {
    super(x, y, z); const c = o.ok ? 0x2f9e5b : 0xc3171d, s = new Shape(); s.box(o.w, 0.35, o.d, 0x2a2d35, 0, 0, 0, { t: 'leather', b: 0.04 }).box(o.w * 0.96, 0.5, o.d * 0.96, C.woodD, 0, 0.35, 0, { t: 'wood', b: 0.08 }).cyl(0.42, 0.62, 0.7, C.wood, 0, 0.85, 0, { seg: 16, t: 'wood' }).ball(0.62, c, 0, 1.85, 0, { seg: 18, t: 'plastic' }).cyl(0.2, 0.2, 6, C.metal, 0, 2.2, 0, { seg: 8, t: 'metal' }); this.m = mesh(G.level.own(s.build())); this.root.add(this.m); if (o.ok) this.name = 'Timbro APPROVATO';
    const sg = G.level.own(new Shape().box(o.w, 0.01, o.d, 0x14141c, 0, 0, 0, { b: 0.002, sh: 0 }).build()); this.sh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x14141c, transparent: true, opacity: 0, depthWrite: false })); G.level.own(this.sh.material as THREE.Material); this.sh.position.y = 0.04; this.root.add(this.sh);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const k = cv.getContext('2d')!; k.strokeStyle = o.ok ? '#1f8a4a' : '#c3171d'; k.lineWidth = 10; k.strokeRect(10, 10, 236, 108); fitText(k, T(o.ok ? 'APPROVATO' : 'RESPINTO'), 128, 66, 210, 64, k.strokeStyle as string); const tx = G.level.own(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; const pg = G.level.own(new THREE.PlaneGeometry(2.4, 1.2).rotateX(-Math.PI / 2)), pm = G.level.own(new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(pg, pm); q.visible = false; this.root.add(q); this.prints.push({ m: q, t: 99 }); } this.range = 40;
  }
  reset() { super.reset(); this.tm = -(this.o?.phase ?? 0); this.m.position.y = 2.5; for (const p of this.prints) { p.m.visible = false; p.t = 99; } }
  protected run(dt: number) {
    const o = this.o, P = G.player, u = (((this.tm % o.period) + o.period) % o.period) / o.period, down = u > 0.62 && u < 0.86, was = this.m.position.y; let y = 2.5; if (u < 0.5) y = 2.5; else if (u < 0.6) y = 2.5 + (u - 0.5) * 6; else if (u < 0.66) y = 3.1 * (1 - (u - 0.6) / 0.06); else if (u < 0.8) y = 0; else y = 2.5 * smooth((u - 0.8) / 0.2); y = Math.max(0.05, y); this.m.position.y = y; (this.sh.material as THREE.MeshBasicMaterial).opacity = u > 0.3 && u < 0.66 ? 0.12 + (u - 0.3) * 1.1 : down ? 0.4 : 0;
    const inside = Math.abs(P.pos.x - this.x) < o.w / 2 + 0.1 && Math.abs(P.pos.z - this.z) < o.d / 2 + 0.1 && Math.abs(P.pos.y - this.y) < 1.6; if (y < 1.1 && was >= 1.1) { this.snd('slam'); if (inside || this.near(9)) G.cam.shake(0.3); const p = this.prints[this.n++ % 3]; p.m.visible = true; p.t = 0; p.m.position.set(rand(-0.2, 0.2), 0.045 + (this.n % 3) * 0.004, 0); p.m.rotation.y = rand(-0.22, 0.22); if (inside && P.state === 'alive') { if (o.ok) { if (P.flat <= 0) { P.press(4.4); G.regia.say('APPROVATO. È sottile il giusto.', 2.4); } } else if (P.flat <= 0) this.kill('squash'); } }
    for (const p of this.prints) { p.t += dt; if (p.t < 20) { p.m.position.x += (o.drift ?? 0) * dt; if (Math.abs(p.m.position.x) > 3.4) p.m.visible = false; } }
  }
}

/** Corda da fila: paletti e cordone rosso, più la linea da non oltrepassare. */
export function queueRope(b: Kit, x0: number, z: number, x1: number) { const s = new Shape(), n = Math.max(1, Math.round((x1 - x0) / 2.6)), w = (x1 - x0) / n; for (let i = 0; i <= n; i++) s.cyl(0.18, 0.22, 0.06, C.gold, x0 + i * w, 0, z, { seg: 12, t: 'metal' }).cyl(0.04, 0.04, 0.9, C.gold, x0 + i * w, 0.05, z, { seg: 8, t: 'metal' }).ball(0.08, C.gold, x0 + i * w, 0.99, z, { seg: 8, t: 'metal' }); for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6, y = 0.86 - Math.sin(u * Math.PI) * 0.22, sl = -Math.cos(u * Math.PI) * 0.4; s.cyl(0.05, 0.05, w / 6 + 0.06, C.red, x0 + (i + u) * w + (w / 12) * Math.cos(sl), y - sl * 0.12, z, { rz: -Math.PI / 2 + sl * 0.7, seg: 7, t: 'fabric' }); } return s; }
export const within = (r: Rect, y = 0, m = 0) => { const p = G.player.pos; return p.x > r[0] - m && p.x < r[2] + m && p.z > r[1] - m && p.z < r[3] + m && Math.abs(p.y - y) < 2; };
