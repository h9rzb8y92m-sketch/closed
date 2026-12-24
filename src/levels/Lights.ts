// Luce d'ambiente: lampade che pendono dal soffitto, aloni caldi sul pavimento e coni appena visibili nell'aria. Due mesh additive per reparto: gli aloni a terra restano sempre, i coni nell'aria si spengono con i dettagli ridotti.
import * as THREE from 'three';
import type { Kit } from './Kit';
import { C } from '../graphics/MeshFactory';
import { rng, TAU } from '../core/util';

const VERT = 'attribute vec3 tint; attribute float a; varying vec3 vC; varying float vA; varying vec2 vU; void main(){ vC=tint; vA=a; vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FRAG = 'varying vec3 vC; varying float vA; varying vec2 vU; void main(){ float d = vU.x < 1.5 ? max(0., 1. - length(vU)) : 1.; gl_FragColor = vec4(vC * vA * d * d, 1.); }';
/** tinta delle lampade per reparto (quelli già illuminati a giorno ne hanno poca) */
const TINT: Record<string, [number, number]> = { show: [0xffb45a, 0.3], garden: [0xffe09a, 0.12], work: [0xbfe0ff, 0.2], food: [0xffa24a, 0.28], light: [0xb48aff, 0.42], depot: [0xcfe6ff, 0.22], kids: [0xffc890, 0.16], office: [0xffd9a0, 0.3] };

export function lights(b: Kit) {
  const L = b.L, r = rng(L.id * 13 + 3), [tc, k] = TINT[b.back ?? 'show'], tint = new THREE.Color(tc), buf = () => ({ P: [] as number[], U: [] as number[], K: [] as number[], A: [] as number[] }), flat = buf(), air = buf(); let to = flat;
  const v = (x: number, y: number, z: number, u: number, w: number, a: number) => { to.P.push(x, y, z); to.U.push(u, w); to.K.push(tint.r, tint.g, tint.b); to.A.push(a); };
  const pool = (x: number, y: number, z: number, R: number, a: number) => { to = flat; for (const [i, j] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) v(x + i * R, y + 0.045, z + j * R, i, j, a); };
  const cone = (x: number, y0: number, y1: number, z: number, R: number, a: number) => { to = air; for (let i = 0; i < 12; i++) { const p = (i * TAU) / 12, q = ((i + 1) * TAU) / 12, r0 = 0.28; for (const [t, w] of [[p, 1], [p, 0], [q, 0], [p, 1], [q, 0], [q, 1]] as const) v(x + Math.sin(t) * (w ? r0 : R), w ? y1 : y0, z + Math.cos(t) * (w ? r0 : R), 2, 0, w ? a : 0); } };
  for (const { r: q, y, hN } of b.rooms) {
    const w = q[2] - q[0], d = q[3] - q[1]; if (w * d < 22) continue; const nx = Math.max(1, Math.round(w / 8.5)), nz = Math.max(1, Math.round(d / 8)), c = [C.red, C.teal, C.yellow, C.white, C.navy][(r() * 5) | 0], h = Math.max(3.5, hN - 0.9);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = q[0] + (w * (i + 0.5)) / nx + (r() - 0.5) * 0.8, z = q[1] + (d * (j + 0.5)) / nz + (r() - 0.5) * 0.8, R = 2.7 + r() * 0.7; pool(x, y, z, R, k); cone(x, y + 0.05, y + h, z, R * 0.62, k * 0.2);
      // la lampada pende solo nella metà alta della stanza: in basso coprirebbe il gioco
      if (b.back !== 'garden' && (z < q[1] + d * 0.45 || (nz === 1 && d < 7))) b.shape(x, z, 'tall').cyl(0.018, 0.018, 4, C.black, x, y + h + 0.3, z, { seg: 4 }).cone(0.42, 0.36, c, x, y + h, z, { seg: 12 }).ball(0.13, C.glow, x, y + h + 0.03, z, { seg: 8, g: 1 });
    }
  }
  for (const g of b.glow) { pool(g.x, g.y, g.z, g.r, k * 1.4); if (g.h) cone(g.x, g.y + 0.05, g.y + g.h, g.z, g.r * 0.62, k * 0.3); }
  const m = L.own(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  for (const q of [flat, air]) { if (!q.P.length) continue; const g = L.own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.U, 2)); g.setAttribute('tint', new THREE.Float32BufferAttribute(q.K, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(q.A, 1)); const o = new THREE.Mesh(g, m); o.renderOrder = 4; o.matrixAutoUpdate = false; L.root.add(o); if (q === air) L.veil = o; }
}
