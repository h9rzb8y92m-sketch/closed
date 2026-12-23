// Il protagonista: proporzioni chibi, occhialoni rettangolari, e uno slot cappello sempre visibile.
import * as THREE from 'three';
import type { Pin } from '../entities/Ragdoll';
import { Shape, mesh, MAT_KRAFT } from './Shape';
import { C, starPts } from './MeshFactory';
import { damp, lerp, TAU } from '../core/util';

export interface HatDef { id: string; name: string; floor: number; desc: string; build: (s: Shape) => void }

/** Gli 8 cappelli. Origine = sommità della testa. */
export const HATS: HatDef[] = [
  { id: 'commesso', name: 'Cappellino da Commesso', floor: 1, desc: 'Ora la gente ti chiede dov’è il bagno.', build: (s) => {
    s.dome(0.37, C.blue, 0, -0.1, -0.02, { s: [1.02, 0.78, 1.04] }).cyl(0.2, 0.24, 0.035, C.navy, 0, -0.1, 0.3, { s: [1.2, 1, 1.15], seg: 16 }).box(0.24, 0.15, 0.03, C.yellow, 0, 0.01, 0.31, { rx: -0.35, b: 0.01 }).box(0.16, 0.03, 0.035, C.navy, 0, 0.07, 0.31, { rx: -0.35, b: 0.005 }).ball(0.045, C.yellow, 0, 0.2, -0.02, { seg: 8 });
  } },
  { id: 'paglia', name: 'Cappello di Paglia da Giardino', floor: 2, desc: 'Protegge dal sole. Al chiuso. Di notte.', build: (s) => {
    s.cyl(0.62, 0.66, 0.045, 0xf0cd7a, 0, -0.1, 0, { seg: 22 }).cyl(0.29, 0.34, 0.24, 0xf0cd7a, 0, -0.08, 0, { seg: 18 }).cyl(0.345, 0.35, 0.08, C.red, 0, -0.06, 0, { seg: 18 }); for (let i = 0; i < 3; i++) s.torus(0.62 - i * 0.13, 0.014, 0xd9b05c, 0, -0.05, 0, { rx: Math.PI / 2, seg: 22 }); s.ball(0.08, C.white, 0.3, 0, 0.14, { seg: 8 }).ball(0.045, C.yellow, 0.36, 0.02, 0.17, { seg: 6 });
  } },
  { id: 'somaro', name: 'Cappello da Somaro', floor: 3, desc: 'Giallo fluorescente. Te lo sei guadagnato.', build: (s) => {
    s.cone(0.31, 0.85, 0xe9ff2e, 0, -0.09, 0, { g: 0.65, seg: 20 }).cyl(0.33, 0.34, 0.07, 0xcfe80f, 0, -0.11, 0, { g: 0.5, seg: 20 });
    s.push(0, 0.16, 0.225, 0, -0.35).box(0.05, 0.25, 0.03, C.black, -0.07, 0, 0, { b: 0.005 }).box(0.13, 0.05, 0.03, C.black, -0.01, 0, 0, { b: 0.005 }).box(0.13, 0.05, 0.03, C.black, -0.01, 0.2, 0, { b: 0.005 }).box(0.05, 0.2, 0.03, C.black, 0.06, 0.025, 0, { b: 0.005 }).pop();
  } },
  { id: 'chef', name: 'Cappello da Chef', floor: 4, desc: 'Profuma di polpette. Tante polpette.', build: (s) => {
    s.cyl(0.32, 0.32, 0.2, C.white, 0, -0.12, 0, { seg: 18, sh: 0.05 }); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; s.ball(0.21, C.white, Math.cos(a) * 0.2, 0.24, Math.sin(a) * 0.2, { seg: 10, sh: 0.12 }); } s.ball(0.25, C.white, 0, 0.34, 0, { seg: 12, sh: 0.05 }).cyl(0.325, 0.325, 0.03, C.greyL, 0, 0.06, 0, { seg: 18 });
  } },
  { id: 'mago', name: 'Cappello da Mago', floor: 5, desc: 'Fa sparire le istruzioni in svedese.', build: (s) => {
    s.cyl(0.58, 0.6, 0.05, 0x2f49b8, 0, -0.1, 0, { seg: 20 }).cyl(0.17, 0.32, 0.4, 0x3557d6, 0, -0.07, 0, { seg: 16 }).cyl(0.07, 0.17, 0.3, 0x3557d6, 0.05, 0.31, 0, { seg: 14, rz: -0.32 }).cone(0.075, 0.26, 0x3557d6, 0.17, 0.52, 0, { seg: 12, rz: -0.95 }).cyl(0.325, 0.335, 0.08, C.gold, 0, -0.06, 0, { seg: 16 });
    s.extrude(starPts(0.09, 0.04), 0.02, C.gold, -0.08, 0.13, 0.26, { g: 0.9, rx: -0.3 }).extrude(starPts(0.06, 0.027), 0.02, C.gold, 0.11, 0.26, 0.18, { g: 0.9, rx: -0.3 }).ball(0.05, C.gold, 0.29, 0.6, 0, { g: 0.8, seg: 8 });
  } },
  { id: 'cowboy', name: 'Cappello da Cowboy di Cartone', floor: 6, desc: 'Questo corridoio è troppo stretto per tutti e due.', build: (s) => {
    s.cyl(0.6, 0.6, 0.05, C.card, 0, -0.1, 0, { seg: 20, s: [0.86, 1, 1.05] }); for (const x of [-1, 1]) s.box(0.22, 0.05, 0.86, C.card, x * 0.5, 0, 0, { rz: x * 0.95, b: 0.02 }); s.cyl(0.24, 0.33, 0.32, 0xd9ab74, 0, -0.07, 0, { seg: 14, s: [0.92, 1, 1.05] }).box(0.1, 0.08, 0.44, C.cardD, 0, 0.22, 0, { b: 0.03 }).cyl(0.335, 0.34, 0.07, C.tape, 0, -0.06, 0, { seg: 14, s: [0.95, 1, 1.06] }).extrude(starPts(0.08, 0.035), 0.03, C.gold, 0, -0.02, 0.33, { g: 0.7 });
  } },
  { id: 'cilindro', name: 'Topper Hat (Cilindro Elegante)', floor: 7, desc: 'Eleganza sproporzionata alla situazione.', build: (s) => {
    s.cyl(0.52, 0.52, 0.05, 0x23232d, 0, -0.1, 0, { seg: 22 }).cyl(0.35, 0.31, 0.56, 0x23232d, 0, -0.07, 0, { seg: 20 }).cyl(0.325, 0.32, 0.11, C.gold, 0, -0.06, 0, { seg: 20, g: 0.35 }).cyl(0.36, 0.36, 0.025, 0x3a3a48, 0, 0.48, 0, { seg: 20 }).torus(0.52, 0.025, 0x3a3a48, 0, -0.07, 0, { rx: Math.PI / 2, seg: 24 });
  } },
  { id: 'paralume', name: 'Paralume con Lampadina Accesa', floor: 8, desc: 'Finalmente un’idea brillante.', build: (s) => {
    s.cyl(0.3, 0.52, 0.5, 0xffe2a8, 0, -0.14, 0, { seg: 18, open: true, g: 0.5 }).cyl(0.305, 0.31, 0.04, C.gold, 0, 0.33, 0, { seg: 18 }).cyl(0.52, 0.53, 0.04, C.gold, 0, -0.14, 0, { seg: 18, open: true }); for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; s.ball(0.035, C.red, Math.cos(a) * 0.52, -0.18, Math.sin(a) * 0.52, { seg: 6 }); } s.cyl(0.07, 0.07, 0.1, C.metal, 0, 0.33, 0, { seg: 10 }).ball(0.15, 0xfff7c4, 0, 0.55, 0, { g: 1, seg: 12 });
  } },
  // premio della tessera completa: fuori catalogo, non si trova in nessuno scatolone
  { id: 'corona', name: 'Corona del Cliente Curioso', floor: 99, desc: 'Ha guardato dappertutto. Non le è stato perdonato.', build: (s) => { s.cyl(0.36, 0.33, 0.2, C.gold, 0, -0.12, 0, { seg: 20, g: 0.3, t: 'metal' }); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; s.cone(0.1, 0.24, C.gold, Math.sin(a) * 0.31, 0.06, Math.cos(a) * 0.31, { seg: 8, g: 0.35, t: 'metal' }).ball(0.05, [C.red, C.teal, C.purple, C.green][i % 4], Math.sin(a) * 0.31, 0.31, Math.cos(a) * 0.31, { seg: 8, g: 0.5 }); } } },
];
const hatGeo = new Map<string, THREE.BufferGeometry>();
export function hatGeometry(id: string) {
  let g = hatGeo.get(id);
  if (!g) { const s = new Shape(); HATS.find((h) => h.id === id)!.build(s); g = s.build(); hatGeo.set(id, g); }
  return g;
}

const SHIRT = 0x6fc4f2, JEANS = 0x34549c, HAIR = 0x7a4a2a;
const part = (f: (s: Shape) => void) => { const s = new Shape(); f(s); return s.build(); };
let parts: Record<string, THREE.BufferGeometry> | null = null;
function heroParts() {
  return (parts ??= {
    head: part((s) => {
      s.ball(0.37, C.skin, 0, 0, 0, { seg: 20, s: [1, 0.95, 0.96], sh: 0.1 });
      // capelli: calotta + ciocche spettinate
      s.ball(0.395, HAIR, 0, 0.075, -0.06, { seg: 16, s: [1.02, 0.92, 0.98], sh: 0.22 });
      for (const x of [-0.33, 0.33]) s.ball(0.12, HAIR, x, 0.06, 0.05, { seg: 9, sh: 0.2 });
      for (const x of [-0.37, 0.37]) s.ball(0.075, C.skin, x, -0.03, 0.02, { seg: 8 });
      // occhiali rettangolari spessi
      for (const x of [-0.165, 0.165]) s.box(0.3, 0.22, 0.07, 0x17171d, x, -0.1, 0.35, { b: 0.035 }).box(0.225, 0.145, 0.02, 0x39404f, x, -0.062, 0.382, { b: 0.008, sh: 0.45 }).box(0.05, 0.1, 0.012, 0xcfe6ff, x - 0.055, -0.035, 0.394, { rz: -0.45, g: 0.6, b: 0.003 });
      s.box(0.09, 0.055, 0.06, 0x17171d, 0, 0.0, 0.36, { b: 0.012 }); for (const x of [-0.33, 0.33]) s.box(0.045, 0.055, 0.34, 0x17171d, x, 0.0, 0.18, { b: 0.012 });
      s.ball(0.05, 0xf0b98c, 0, -0.11, 0.37, { seg: 8 }).box(0.11, 0.028, 0.02, 0x9c4a3a, 0.015, -0.225, 0.325, { rz: 0.1, b: 0.008 });
    }),
    tufts: part((s) => {
      for (const [x, y, z, r] of [[-0.2, 0.26, 0.2, 0.15], [0.02, 0.31, 0.22, 0.16], [0.22, 0.26, 0.17, 0.14], [0, 0.4, -0.06, 0.14], [0.13, 0.4, 0.05, 0.1], [-0.15, 0.36, -0.2, 0.14], [0.2, 0.3, -0.25, 0.14]]) s.ball(r, HAIR, x, y, z, { seg: 9, sh: 0.2 });
    }),
    fringe: part((s) => { for (const [x, y, z, r] of [[-0.19, 0.17, 0.24, 0.11], [0.03, 0.19, 0.27, 0.115], [0.22, 0.17, 0.2, 0.1]]) s.ball(r, HAIR, x, y, z, { seg: 9, sh: 0.2, s: [1, 0.7, 1] }); }),
    torso: part((s) => { s.box(0.42, 0.4, 0.29, SHIRT, 0, 0, 0, { b: 0.09 }).box(0.38, 0.09, 0.27, JEANS, 0, -0.03, 0, { b: 0.04 }).cyl(0.11, 0.13, 0.06, C.skin, 0, 0.37, 0, { seg: 10 }).torus(0.125, 0.028, 0x57abd8, 0, 0.385, 0.005, { rx: Math.PI / 2, seg: 12 }); }),
    arm: part((s) => { s.cyl(0.075, 0.085, 0.17, SHIRT, 0, -0.17, 0, { seg: 10 }).ball(0.078, SHIRT, 0, 0, 0, { seg: 10 }).cyl(0.058, 0.055, 0.15, C.skin, 0, -0.3, 0, { seg: 8 }).ball(0.075, C.skin, 0, -0.33, 0, { seg: 9 }); }),
    leg: part((s) => { s.cyl(0.1, 0.09, 0.24, JEANS, 0, -0.24, 0, { seg: 10 }).box(0.17, 0.1, 0.27, C.white, 0, -0.33, 0.045, { b: 0.04 }).box(0.175, 0.04, 0.275, C.red, 0, -0.34, 0.045, { b: 0.015 }); }),
    stool: part((s) => { s.box(0.86, 0.13, 0.86, C.woodL, 0, 0.5, 0, { b: 0.05 }); for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) s.cyl(0.055, 0.045, 0.52, C.woodD, x, 0, z, { seg: 8 }); s.box(0.3, 0.12, 0.05, 0x17171d, -0.17, 0.46, 0.44, { b: 0.03 }).box(0.3, 0.12, 0.05, 0x17171d, 0.17, 0.46, 0.44, { b: 0.03 }).box(0.34, 0.02, 0.24, C.yellow, 0.06, 0.63, 0, { ry: 0.4, b: 0.005 }); }),
  });
}

export type Pose = 'run' | 'air' | 'celebrate' | 'attack' | 'tumble' | 'sleep' | 'climb' | 'ride' | 'read' | 'flop';

export class Hero {
  /** testa grossa (vedi ui/Eggs.ts) */ static big = false;
  root = new THREE.Group();     // posizione + orientamento
  body = new THREE.Group();     // squash & stretch, pose di morte
  head: THREE.Mesh; torso: THREE.Mesh; armL: THREE.Mesh; armR: THREE.Mesh; legL: THREE.Mesh; legR: THREE.Mesh;
  hat: THREE.Mesh | null = null; hatId = '';
  tool: THREE.Mesh | null = null;
  stool: THREE.Mesh; private tufts: THREE.Mesh; private fringe: THREE.Mesh;
  phase = 0; private t = 0; private moveK = 0; squash = 1;
  constructor() {
    const p = heroParts();
    this.head = mesh(p.head); this.torso = mesh(p.torso); this.armL = mesh(p.arm); this.armR = mesh(p.arm); this.legL = mesh(p.leg); this.legR = mesh(p.leg);
    this.torso.position.y = 0.34; this.head.position.y = 1.03;
    this.armL.position.set(-0.26, 0.66, 0); this.armR.position.set(0.26, 0.66, 0); this.legL.position.set(-0.11, 0.35, 0); this.legR.position.set(0.11, 0.35, 0);
    this.body.add(this.head, this.torso, this.armL, this.armR, this.legL, this.legR);
    this.stool = mesh(p.stool); this.stool.visible = false;
    this.tufts = mesh(p.tufts); this.fringe = mesh(p.fringe); this.fringe.visible = false; this.head.add(this.tufts, this.fringe);
    this.root.add(this.body, this.stool);
  }
  /** Diventa la propria copia di cartone, con un cartello sopra la testa. */
  cardboard(sign: THREE.Object3D) { this.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = MAT_KRAFT; }); this.root.add(sign); return this; }
  /** testa, busto, braccia, gambe: nell'ordine che usa Ragdoll */ get parts() { return [this.head, this.torso, this.armL, this.armR, this.legL, this.legR]; }
  /** Il corpo smette di essere animato: i pezzi li muove qualcun altro. */
  limp() { const b = this.body; b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1); this.torso.scale.set(1, 1, 1); this.head.scale.setScalar(Hero.big ? 1.7 : 1); }
  /** Rimette i pezzi al loro posto. */
  private brace() { this.torso.position.set(0, 0.34, 0); this.torso.rotation.set(0, 0, 0); this.head.position.set(0, 1.03, 0); this.armL.position.set(-0.26, 0.66, 0); this.armR.position.set(0.26, 0.66, 0); this.legL.position.set(-0.11, 0.35, 0); this.legR.position.set(0.11, 0.35, 0); }
  /** Ferma la posa attuale, vista da un corpo girato di `face`: da qui ci si rialza. */
  freeze(face: number): Pin[] { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -face); return this.parts.map((m) => ({ p: m.position.clone().applyQuaternion(q), q: q.clone().multiply(m.quaternion) })); }
  /** Dopo `animate`: k = 0 è la posa a terra, 1 quella in piedi. */
  rise(from: Pin[], k: number) { const b = this.body; b.position.multiplyScalar(k); b.quaternion.slerp(new THREE.Quaternion(), 1 - k); this.parts.forEach((m, i) => { m.position.lerp(from[i].p, 1 - k); m.quaternion.slerp(from[i].q, 1 - k); }); }
  setHat(id: string) {
    if (this.hatId === id) return;
    this.hatId = id;
    if (this.hat) this.head.remove(this.hat);
    this.hat = null;
    this.tufts.visible = !id; this.fringe.visible = !!id;
    if (id) { this.hat = mesh(hatGeometry(id)); this.hat.position.set(0, 0.36, -0.02); this.hat.rotation.x = -0.1; this.head.add(this.hat); }
  }
  setTool(g: THREE.BufferGeometry | null) {
    if (this.tool) this.armR.remove(this.tool);
    this.tool = g ? mesh(g) : null;
    if (this.tool) { this.tool.position.set(0, -0.34, 0.05); this.tool.rotation.set(1.35, 0, 0); this.tool.scale.setScalar(0.85); this.armR.add(this.tool); }
  }
  /** Animazione procedurale: `speed` 0..1, `k` avanzamento della posa (attacco, caduta…). */
  animate(dt: number, pose: Pose, speed: number, k = 0) {
    this.t += dt; this.brace();
    this.moveK = damp(this.moveK, speed, 16, dt);
    this.phase += dt * (6 + 11 * speed) * (speed > 0.05 ? 1 : 0);
    const m = this.moveK, sw = Math.sin(this.phase), bob = Math.abs(Math.cos(this.phase));
    const br = Math.sin(this.t * 2.4) * 0.012 * (1 - m);
    const b = this.body;
    b.position.y = bob * 0.09 * m; b.rotation.set(0.16 * m, 0, sw * 0.075 * m);
    const fat = Math.min(1.75, 1 / Math.sqrt(this.squash)); b.scale.set(fat, this.squash, fat);
    this.torso.scale.set(1, 1 + br, 1 + br * 1.5); this.torso.rotation.y = sw * 0.14 * m;
    this.head.position.y = 1.03 + br + Math.sin(this.phase * 2) * 0.012 * m; this.head.rotation.set(-0.08 * m, Math.sin(this.t * 0.7) * 0.12 * (1 - m), -sw * 0.05 * m);
    this.head.scale.setScalar(Hero.big ? 1.7 : 1); if (Hero.big) this.head.position.y += 0.2;
    this.legL.rotation.set(sw * 1.05 * m, 0, 0); this.legR.rotation.set(-sw * 1.05 * m, 0, 0);
    this.armL.rotation.set(-sw * 1.15 * m, 0, -0.16 - 0.14 * m); this.armR.rotation.set(sw * 1.15 * m, 0, 0.16 + 0.14 * m);
    if (this.tool) this.armR.rotation.x = lerp(this.armR.rotation.x, -0.5, 0.5);
    switch (pose) {
      case 'air': this.armL.rotation.set(-0.4, 0, -2.2); this.armR.rotation.set(-0.4, 0, 2.2); this.legL.rotation.x = 0.7; this.legR.rotation.x = -0.5; break;
      case 'celebrate': this.armL.rotation.set(-0.15, 0, -2.85); this.armR.rotation.set(-0.15, 0, 2.85); this.head.rotation.x = -0.28; b.position.y = Math.abs(Math.sin(this.t * 6)) * 0.05; break;
      case 'attack': { const a = k < 0.35 ? lerp(-0.4, -2.9, k / 0.35) : lerp(-2.9, 0.5, (k - 0.35) / 0.65); this.armR.rotation.set(a, 0, 0.1); this.torso.rotation.y = lerp(-0.5, 0.6, k); b.rotation.x = k > 0.35 ? 0.25 : -0.12; break; }
      case 'tumble': this.armL.rotation.set(Math.sin(this.t * 26) * 1.4, 0, -1.7); this.armR.rotation.set(Math.cos(this.t * 24) * 1.4, 0, 1.7); this.legL.rotation.x = Math.sin(this.t * 22) * 1.1; this.legR.rotation.x = -Math.sin(this.t * 22) * 1.1; break;
      case 'sleep': b.rotation.set(-Math.PI / 2, 0, 0); b.position.set(0, 0.24, 0.55); this.armL.rotation.set(0, 0, -0.5); this.armR.rotation.set(0, 0, 1.2); this.legL.rotation.x = 0; this.legR.rotation.x = 0.1; this.torso.scale.z = 1 + Math.sin(this.t * 1.8) * 0.07; this.head.rotation.set(0, 0.25, 0); break;
      case 'ride': this.armL.rotation.set(-1.25, 0, 0.12); this.armR.rotation.set(-1.25, 0, -0.12); this.legL.rotation.x = this.legR.rotation.x = -0.25; b.rotation.x = 0.1 + Math.sin(this.t * 31) * 0.012; break;
      case 'climb': { const c = Math.sin(this.phase * 0.8); this.armL.rotation.set(-2.5 - c * 0.5, 0, -0.15); this.armR.rotation.set(-2.5 + c * 0.5, 0, 0.15); this.legL.rotation.x = -0.6 - c * 0.5; this.legR.rotation.x = -0.6 + c * 0.5; b.rotation.set(-0.12, 0, c * 0.06); break; }
      case 'flop': b.rotation.set(Math.PI / 2 - 0.05, 0, 0); b.position.set(0, 0.2, -0.45); this.armL.rotation.set(-2.7, 0, -0.5); this.armR.rotation.set(-2.7, 0, 0.5); this.legL.rotation.x = Math.sin(this.t * 14) * 0.15; this.legR.rotation.x = 0.1; this.head.rotation.x = -0.35; break;
      case 'read': this.head.rotation.x = 0.12; this.armR.rotation.set(-1.9, 0, -0.35); break;
    }
    if (pose !== 'sleep' && pose !== 'flop') b.position.z = 0;
  }
}
