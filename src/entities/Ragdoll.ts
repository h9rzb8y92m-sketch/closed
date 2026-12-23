// Bambola di pezza: nove punti con un peso, legati da distanze fisse, che cadono, sbattono e rimbalzano sul reparto vero.
// La usano il corpo dopo una morte e, in modalità INSANE, il protagonista ogni volta che qualcuno lo tocca.
import * as THREE from 'three';
import { G } from '../core/ctx';
import { clamp, rand } from '../core/util';
import type { Hero } from '../graphics/Hero';
import type { Solid } from '../levels/LevelBuilder';

/** spalle, fianchi, testa, mani, piedi: posizione a riposo e raggio */
const PT: [number, number, number, number][] = [[-0.22, 0.68, 0, 0.14], [0.22, 0.68, 0, 0.14], [-0.11, 0.36, 0, 0.14], [0.11, 0.36, 0, 0.14], [0, 1.05, 0, 0.35], [-0.3, 0.34, 0.02, 0.08], [0.3, 0.34, 0.02, 0.08], [-0.12, 0.07, 0.04, 0.1], [0.12, 0.07, 0.04, 0.1]];
/** a, b, lunghezza, solo minimo */
const LINK: [number, number, number, boolean][] = ([[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [4, 0], [4, 1], [5, 0], [6, 1], [7, 2], [8, 3]] as [number, number][]).map(([a, b]) => [a, b, Math.hypot(PT[a][0] - PT[b][0], PT[a][1] - PT[b][1], PT[a][2] - PT[b][2]), false]);
LINK.push([4, 2, 0.6, true], [4, 3, 0.6, true], [5, 6, 0.2, true], [7, 8, 0.18, true], [5, 4, 0.36, true], [6, 4, 0.36, true], [7, 4, 0.62, true], [8, 4, 0.62, true], [5, 3, 0.16, true], [6, 2, 0.16, true]);
const GR = 22, A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
export interface Pin { p: THREE.Vector3; q: THREE.Quaternion }

export class Ragdoll {
  on = false; t = 0; speed = 0; /** colpo più forte di questo passo */ bump = 0; private p = PT.map(() => new THREE.Vector3()); private o = PT.map(() => new THREE.Vector3()); private hush = 0;
  /** Dal corpo in piedi in `at`, girato di `face`, lanciato a velocità `v`; `spin` lo fa ruotare in avanti. */
  start(at: THREE.Vector3, face: number, v: THREE.Vector3, spin = 0) {
    const c = Math.cos(face), s = Math.sin(face), dt = 1 / 60, l = Math.hypot(v.x, v.z) || 1; this.on = true; this.t = 0; this.hush = 0;
    PT.forEach(([x, y, z], i) => { const p = this.p[i].set(at.x + x * c + z * s, at.y + y + 0.04, at.z - x * s + z * c), h = y - 0.55; this.o[i].set(p.x - (v.x + (v.x / l) * h * spin + rand(-0.7, 0.7)) * dt, p.y - (v.y + rand(-0.8, 0.8)) * dt, p.z - (v.z + (v.z / l) * h * spin + rand(-0.7, 0.7)) * dt); });
  }
  /** Un altro spintone mentre è già a terra. */
  hit(vx: number, vy: number, vz: number) { for (const o of this.o) { o.x -= (vx + rand(-1, 1)) / 60; o.y -= (vy + rand(-1, 1)) / 60; o.z -= (vz + rand(-1, 1)) / 60; } this.t = Math.min(this.t, 0.3); }
  copy(d: Ragdoll) { this.on = true; this.t = 0; d.p.forEach((q, i) => { this.p[i].copy(q); this.o[i].copy(d.o[i]); }); }
  get hips() { return A.addVectors(this.p[2], this.p[3]).multiplyScalar(0.5); }
  get vel() { return B.subVectors(this.p[2], this.o[2]).multiplyScalar(60); }
  /** Verso cui punta il petto: serve per rialzarsi. */
  get face() { X.subVectors(this.p[1], this.p[0]); Y.addVectors(this.p[0], this.p[1]).sub(this.p[2]).sub(this.p[3]); Z.crossVectors(X, Y); if (Math.hypot(Z.x, Z.z) < 0.02) Z.copy(Y); return Math.atan2(Z.x, Z.z); }

  step(dt: number) {
    const P = this.p, O = this.o, L = G.level; this.t += dt; this.hush -= dt; this.bump = 0; let sp = 0;
    for (let i = 0; i < 9; i++) { const p = P[i], o = O[i], k = 0.994, vx = clamp((p.x - o.x) * k, -0.42, 0.42), vy = clamp((p.y - o.y) * k, -0.42, 0.42), vz = clamp((p.z - o.z) * k, -0.42, 0.42); o.copy(p); p.x += vx; p.y += vy - GR * dt * dt; p.z += vz; sp += Math.hypot(vx, vy, vz); }
    this.speed = sp / 9 / dt; for (let it = 0; it < 6; it++) { for (const [a, b, len, min] of LINK) { const p = P[a], q = P[b], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.hypot(dx, dy, dz) || 0.001; if (min && d >= len) continue; const k = ((d - len) / d) * 0.5; p.x += dx * k; p.y += dy * k; p.z += dz * k; q.x -= dx * k; q.y -= dy * k; q.z -= dz * k; } if (it === 2 || it === 5) for (let i = 0; i < 9; i++) this.touch(L, i); }
    if (this.bump > 2.4 && this.hush <= 0) { this.hush = 0.09; const v = clamp(this.bump / 11, 0.15, 1); G.audio.sfx(this.bump > 7 ? 'tonfo' : 'osso', v); if (this.bump > 5) G.fx.dust(P[2].x, P[2].y, P[2].z, 3); }
  }
  /** Un punto contro il reparto: pavimento, mobili, muri e confini invisibili. */
  private touch(L: typeof G.level, i: number) {
    const p = this.p[i], o = this.o[i], r = PT[i][3], bounce = i === 4 ? 0.5 : 0.22;
    const land = (nx: number, ny: number, nz: number, d: number, soft = 1) => { const vx = p.x - o.x, vy = p.y - o.y, vz = p.z - o.z, vn = vx * nx + vy * ny + vz * nz; p.x += nx * d; p.y += ny * d; p.z += nz * d; if (vn < 0) { this.bump = Math.max(this.bump, -vn * 60); const f = ny > 0.5 ? 0.8 : 0.94, tx = (vx - vn * nx) * f, ty = (vy - vn * ny) * f, tz = (vz - vn * nz) * f, b = -vn * bounce * soft; o.set(p.x - tx - nx * b, p.y - ty - ny * b, p.z - tz - nz * b); } else o.addScaledVector(A.set(nx, ny, nz), d); };
    const y = L.floorAt(p.x, p.z, Math.max(o.y, p.y) + 0.12, 0.02); if (p.y - r < y && y > -90) land(0, 1, 0, y + r - p.y);
    const side = (s: Solid) => { if (s.tag === 'ball' || p.y > s.y1 || p.y < s.y0 - r) return; const nx = p.x - clamp(p.x, s.x0, s.x1), nz = p.z - clamp(p.z, s.z0, s.z1), d = Math.hypot(nx, nz); if (d >= r) return; if (d > 1e-4) { land(nx / d, 0, nz / d, r - d); return; } const a = p.x - s.x0, b = s.x1 - p.x, c = p.z - s.z0, e = s.z1 - p.z, u = s.y1 - p.y, m = Math.min(a, b, c, e, u); if (m === u) land(0, 1, 0, u + r); else if (m === a) land(-1, 0, 0, a + r); else if (m === b) land(1, 0, 0, b + r); else if (m === c) land(0, 0, -1, c + r); else land(0, 0, 1, e + r); };
    L.near(p.x, p.z, r, side); if (i < 5) L.nearLimit(p.x, p.z, r, side);
  }
  /** Porta il modello nella posa dei nove punti. La radice resta dritta, sui fianchi. */
  write(h: Hero, root: THREE.Vector3) {
    const P = this.p; h.limp(); const g = h.parts, set = (m: THREE.Object3D, at: THREE.Vector3) => { m.position.copy(at).sub(root); m.quaternion.setFromRotationMatrix(M); };
    X.subVectors(P[1], P[0]).normalize(); Y.addVectors(P[0], P[1]).sub(P[2]).sub(P[3]).normalize(); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); A.addVectors(P[2], P[3]).multiplyScalar(0.5).addScaledVector(Y, -0.02); set(g[1], A);
    const f = B.copy(Z), up = Y.clone(); Y.subVectors(P[4], A.addVectors(P[0], P[1]).multiplyScalar(0.5)).normalize(); X.crossVectors(Y, f).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); set(g[0], P[4]);
    // braccia e gambe pendono dal loro attacco verso la mano o il piede
    for (const [k, a, b] of [[2, 0, 5], [3, 1, 6], [4, 2, 7], [5, 3, 8]] as const) { Y.subVectors(P[a], P[b]).normalize(); X.crossVectors(Y, f); if (X.lengthSq() < 1e-4) X.crossVectors(Y, up); X.normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); set(g[k], P[a]); }
  }
}
