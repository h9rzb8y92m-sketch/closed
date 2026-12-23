// Particelle con object pooling: due InstancedMesh (schegge opache, bagliori) e zero allocazioni in partita.
import * as THREE from 'three';
import { pick, rand, TAU } from '../core/util';
import { C, starPts } from './MeshFactory';

interface P { on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; rz: number; wx: number; wy: number; life: number; max: number; s: number; sx: number; sy: number; sz: number; grav: number; drag: number; floor: number; puff: boolean }
interface Burst { n: number; colors: number[]; spd?: number; up?: number; size?: number; life?: number; grav?: number; drag?: number; spread?: number; shape?: [number, number, number]; puff?: boolean }

class Pool {
  mesh: THREE.InstancedMesh; ps: P[] = []; private i = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color(); alive = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, cast: boolean) {
    this.mesh = new THREE.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.mesh.castShadow = cast; this.mesh.count = 0;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) { this.ps.push({ on: false } as P); this.mesh.setColorAt(i, this.c.set(0xffffff)); }
  }
  emit(x: number, y: number, z: number, b: Burst, floor: number) {
    for (let k = 0; k < b.n; k++) {
      this.i = (this.i + 1) % this.ps.length; const p = this.ps[this.i], a = rand(TAU), r = rand(b.spread ?? 0.3), sp = rand(0.35, 1) * (b.spd ?? 4), sh = b.shape ?? [1, 1, 1], sc = (b.size ?? 0.14) * rand(0.6, 1.3);
      p.on = true; p.x = x + Math.cos(a) * r; p.y = y + rand(b.spread ?? 0.3); p.z = z + Math.sin(a) * r; p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = (b.up ?? 5) * rand(0.4, 1.1);
      p.rx = rand(6); p.ry = rand(6); p.rz = rand(6); p.wx = rand(-14, 14); p.wy = rand(-14, 14); p.max = p.life = (b.life ?? 0.9) * rand(0.7, 1.25); p.s = sc; p.sx = sh[0]; p.sy = sh[1]; p.sz = sh[2]; p.grav = b.grav ?? 16; p.drag = b.drag ?? 0.4; p.floor = floor; p.puff = !!b.puff;
      this.mesh.setColorAt(this.i, this.c.set(pick(b.colors)));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  step(dt: number) {
    let n = 0, top = 0;
    for (let i = 0; i < this.ps.length; i++) {
      const p = this.ps[i]; if (!p.on) continue;
      p.life -= dt; if (p.life <= 0) { p.on = false; this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); continue; }
      const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.ry += p.wy * dt;
      if (p.y < p.floor + p.s * 0.4 && p.vy < 0 && p.grav > 0) { p.y = p.floor + p.s * 0.4; p.vy *= -0.38; p.vx *= 0.6; p.vz *= 0.6; p.wx *= 0.5; p.wy *= 0.5; }
      const t = p.life / p.max, k = p.puff ? p.s * (1.6 - t) * Math.min(1, t * 3) : p.s * Math.min(1, t * 2.6);
      this.mesh.setMatrixAt(i, this.m.compose(this.v.set(p.x, p.y, p.z), this.q.setFromEuler(this.e.set(p.rx, p.ry, p.rz)), this.s.set(k * p.sx, k * p.sy, k * p.sz))); n++; top = i + 1;
    }
    this.alive = n; this.mesh.count = Math.max(top, n ? this.mesh.count : 0); if (!n) this.mesh.count = 0; else this.mesh.count = this.ps.length; this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear() { for (let i = 0; i < this.ps.length; i++) { this.ps[i].on = false; this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); } this.mesh.count = 0; }
}

export class ParticleSystem {
  private chips: Pool; private puffs: Pool; private stars: Pool; group = new THREE.Group(); floor = 0; mul = 1;
  constructor() {
    this.chips = new Pool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 260, true);
    this.puffs = new Pool(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.88 }), 180, false);
    const sg = new THREE.ExtrudeGeometry(new THREE.Shape(starPts(1, 0.45).map((p) => new THREE.Vector2(p[0], p[1]))), { depth: 0.3, bevelEnabled: false });
    this.stars = new Pool(sg, new THREE.MeshBasicMaterial(), 90, false);
    this.group.add(this.chips.mesh, this.puffs.mesh, this.stars.mesh);
    this.clear();
  }
  private n(n: number) { return Math.max(1, Math.round(n * this.mul)); }
  wood(x: number, y: number, z: number, n = 14, c: number[] = [C.wood, C.woodL, C.woodD]) { this.chips.emit(x, y, z, { n: this.n(n), colors: c, shape: [2.2, 0.35, 0.8], size: 0.17, spd: 5, up: 6.5 }, this.floor); this.chips.emit(x, y, z, { n: this.n(n * 0.4), colors: [C.metal, C.gold], size: 0.09, spd: 6, up: 7 }, this.floor); this.dust(x, y, z, 5); }
  bits(x: number, y: number, z: number, colors: number[], n = 12, size = 0.14, spd = 5, up = 6) { this.chips.emit(x, y, z, { n: this.n(n), colors, size, spd, up }, this.floor); }
  card(x: number, y: number, z: number, n = 14) { this.chips.emit(x, y, z, { n: this.n(n), colors: [C.card, 0xd9ab74, C.cardD, C.tape], shape: [1.6, 0.2, 1.3], size: 0.24, spd: 5, up: 6.5, drag: 1.5 }, this.floor); this.dust(x, y, z, 6, 0xe8cfa6); }
  dust(x: number, y: number, z: number, n = 6, c = 0xf6ecd8) { this.puffs.emit(x, y, z, { n: this.n(n), colors: [c], size: 0.22, spd: 2.4, up: 1.2, grav: -0.6, drag: 3, life: 0.5, puff: true }, -99); }
  confetti(x: number, y: number, z: number, n = 26) { this.chips.emit(x, y, z, { n: this.n(n), colors: [C.red, C.yellow, C.teal, C.pink, C.blue, C.white], shape: [1, 0.12, 0.7], size: 0.15, spd: 3.4, up: 8, grav: 11, drag: 1.7, life: 1.5 }, this.floor); }
  burstStars(x: number, y: number, z: number, n = 8, colors = [C.gold, C.yellow, C.white]) { this.stars.emit(x, y, z, { n: this.n(n), colors, size: 0.17, spd: 5, up: 5, grav: 9, life: 0.8 }, -99); }
  flame(x: number, y: number, z: number, n = 2, s = 0.24) { this.puffs.emit(x, y, z, { n, colors: [0xffdd55, 0xff9a2e, 0xff5a1f], size: s, spd: 1.1, up: 3.2, grav: -5, drag: 1.4, life: 0.5, spread: 0.28, puff: false }, -99); }
  boom(x: number, y: number, z: number, k = 1) { this.puffs.emit(x, y, z, { n: this.n(14 * k), colors: [0xffffff, 0xffdd55, 0xff9a2e, 0xff5a1f], size: 0.42 * k, spd: 6 * k, up: 4, grav: 0, drag: 4, life: 0.5 }, -99); this.dust(x, y, z, 8 * k, 0xd8d8e0); }
  splash(x: number, y: number, z: number, n = 18) { this.puffs.emit(x, y, z, { n: this.n(n), colors: [0xffffff, 0xaee6ff, 0x6fcbf0], size: 0.14, spd: 3, up: 7, grav: 18, life: 0.75 }, -99); }
  spark(x: number, y: number, z: number, n = 5, c = 0xfff2a0) { this.puffs.emit(x, y, z, { n: this.n(n), colors: [c, 0xffffff], size: 0.07, spd: 4, up: 3, grav: 6, life: 0.35 }, -99); }
  snow(x: number, y: number, z: number, n = 8) { this.puffs.emit(x, y, z, { n: this.n(n), colors: [0xffffff, 0xe4f6ff], size: 0.13, spd: 3, up: 3, grav: 8, life: 0.6 }, -99); }
  step(dt: number) { this.chips.step(dt); this.puffs.step(dt); this.stars.step(dt); }
  clear() { this.chips.clear(); this.puffs.clear(); this.stars.clear(); }
}
