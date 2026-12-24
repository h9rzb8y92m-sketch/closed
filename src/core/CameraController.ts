// Camera 3/4 con smoothing, look-ahead, preset di zona, inquadrature fisse e screen-shake.
import * as THREE from 'three';
import { clamp, damp, lerp, rand } from './util';

export interface CamPreset {
  /** inclinazione in gradi */ pitch?: number; dist?: number; yaw?: number; fov?: number;
  ox?: number; oy?: number; oz?: number; look?: number;
  /** punto fisso (arene, puzzle a schermata intera) */ fix?: [number, number, number]; /** peso 0..1 del punto fisso */ w?: number;
  /** velocità di transizione */ k?: number;
}
const BASE: Required<Omit<CamPreset, 'fix'>> = { pitch: 41, dist: 12.4, yaw: 0, fov: 43, ox: 0, oy: 0.9, oz: -0.7, look: 1.5, w: 1, k: 3 };

export class CameraController {
  cam = new THREE.PerspectiveCamera(38, 1.8, 0.5, 170);
  private cur = { ...BASE }; private tgt = { ...BASE };
  private fix = new THREE.Vector3(); private fixW = 0; private fixT = 0;
  private f = new THREE.Vector3(); private la = new THREE.Vector2(); private pos = new THREE.Vector3();
  /** modalità sviluppatore: moltiplicatore di distanza e mappa libera */ mul = 1; private mulS = 1; map: { x: number; y: number; z: number; d: number } | null = null;
  /** dettagli ridotti: il negozio in lontananza finisce prima */ short = false;
  /** inquadratura di scena: finché c'è, comanda lei */ cine: { p: THREE.Vector3; l: THREE.Vector3; fov: number } | null = null;
  /** inclinazione laterale, per i pavimenti che cedono */ roll = 0;
  private trauma = 0; private fast = 0; private time = 0; private preset: CamPreset | null = null;
  /** yaw attuale: il joystick è sempre relativo a ciò che si vede */
  get yaw() { return this.cur.yaw; }
  get focus() { return this.f; }

  set(p: CamPreset | null) {
    if (p === this.preset) return;
    this.preset = p; this.tgt = { ...BASE, ...(p ?? {}) } as typeof BASE;
    if (p?.fix) { this.fix.set(...p.fix); this.fixT = p.w ?? 1; } else this.fixT = 0;
  }
  shake(a: number) { this.trauma = clamp(this.trauma + a, 0, 1); }
  /** Rientro rapido sul giocatore dopo un respawn. */
  hurry(t = 0.45) { this.fast = t; }
  snap(p: THREE.Vector3) { this.f.copy(p); this.la.set(0, 0); this.cur = { ...this.tgt }; this.fixW = this.fixT; }

  update(dt: number, p: THREE.Vector3, vx: number, vz: number, focus: THREE.Vector3 | null) {
    this.time += dt; this.fast = Math.max(0, this.fast - dt);
    const c = this.cur, t = this.tgt, k = t.k;
    for (const n of ['pitch', 'dist', 'yaw', 'fov', 'ox', 'oy', 'oz', 'look'] as const) c[n] = damp(c[n], t[n], k, dt);
    this.fixW = damp(this.fixW, this.fixT, k, dt);
    this.la.x = damp(this.la.x, vx * c.look * 0.18, 2.2, dt); this.la.y = damp(this.la.y, vz * c.look * 0.18, 2.2, dt);
    const s = focus ?? p, kk = this.fast > 0 ? 13 : 7;
    this.f.x = damp(this.f.x, s.x, kk, dt); this.f.z = damp(this.f.z, s.z, kk, dt); this.f.y = damp(this.f.y, s.y, this.fast > 0 ? 13 : 4.5, dt);
    const asp = this.cam.aspect;
    // in verticale ci si allontana per mantenere leggibili le corsie
    const far = asp < 1.35 ? lerp(1.55, 1, clamp((asp - 0.45) / 0.9, 0, 1)) : 1;
    const tx = lerp(this.f.x + this.la.x + c.ox, this.fix.x, this.fixW), ty = lerp(this.f.y + c.oy, this.fix.y, this.fixW), tz = lerp(this.f.z + this.la.y + c.oz, this.fix.z, this.fixW);
    this.mulS = damp(this.mulS, this.mul, 6, dt); const a = (c.pitch * Math.PI) / 180, d = c.dist * far * this.mulS, y = c.yaw;
    this.pos.set(tx + Math.sin(y) * Math.cos(a) * d, ty + Math.sin(a) * d, tz + Math.cos(y) * Math.cos(a) * d);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const q = this.trauma * this.trauma;
    this.cam.position.copy(this.pos);
    this.cam.up.set(0, 1, 0); if (c.pitch > 84) this.cam.up.set(-Math.sin(y), 0, -Math.cos(y));
    this.cam.lookAt(tx, ty, tz);
    const cn = this.cine; if (cn) { const wide = asp < 1.35 ? lerp(1.5, 1, clamp((asp - 0.45) / 0.9, 0, 1)) : 1; this.f.copy(cn.l); this.cam.up.set(0, 1, 0); this.cam.position.lerpVectors(cn.l, cn.p, wide); this.cam.lookAt(cn.l); }
    if (Math.abs(this.roll) > 0.001 && !cn) this.cam.rotateZ(this.roll);
    if (q > 0.001) { this.cam.position.x += rand(-1, 1) * q * 0.42; this.cam.position.y += rand(-1, 1) * q * 0.34; this.cam.rotateZ(rand(-1, 1) * q * 0.03); }
    const m = this.map, fz = m || this.mulS > 1.01 ? 420 : this.short ? 95 : 170; if (m) { this.cam.up.set(0, 1, 0); this.cam.position.set(m.x, m.y + m.d * 0.88, m.z + m.d * 0.475); this.cam.lookAt(m.x, m.y, m.z); this.cam.updateMatrixWorld(); } /* il piano vicino segue la distanza: a parità di bit la profondità distingue strati quattro o cinque volte più sottili */ const nz = cn ? clamp(this.cam.position.distanceTo(cn.l) * 0.16, 0.3, 1.6) : clamp(this.cam.position.distanceTo(this.f) * 0.22, 0.5, 2.6); if (this.cam.far !== fz || Math.abs(this.cam.near - nz) > nz * 0.12) { this.cam.far = fz; this.cam.near = nz; this.cam.updateProjectionMatrix(); }
    const fov = cn ? cn.fov * (asp < 1.35 ? lerp(1.42, 1, clamp((asp - 0.45) / 0.9, 0, 1)) : 1) : c.fov; if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
  }
  resize(w: number, h: number) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
}
