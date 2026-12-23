// Scorrevolezza a 90, 120, 144 Hz e oltre. La simulazione resta a 60 passi al secondo (salti e trappole identici su ogni schermo);
// fra un passo e l'altro ogni oggetto in movimento viene disegnato nel punto intermedio. Le posizioni vere non si toccano: si scrive solo la matrice da disegnare.
import * as THREE from 'three';

interface Rec { t: number; in: THREE.Object3D | null; p0: THREE.Vector3; p1: THREE.Vector3; q0: THREE.Quaternion; q1: THREE.Quaternion; s0: THREE.Vector3; s1: THREE.Vector3 }
type Obj = THREE.Object3D & { __r?: Rec };
const JUMP = 2.2 ** 2; // oltre 2,2 metri in un passo è un teletrasporto: niente scia
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();

export class Smooth {
  private moved: Obj[] = []; private tick = 0;
  /** oggetti che qualcun altro piazza già a ogni fotogramma (il protagonista, il sole) */ skip = new Set<THREE.Object3D>();
  /** Da chiamare dopo ogni passo: confronta con il passo prima e tiene l'elenco di ciò che si è mosso. */
  record(root: THREE.Object3D) { this.moved.length = 0; this.tick++; for (const c of root.children) this.walk(c as Obj); }
  private walk(o: Obj) {
    if (!o.visible) return; let r = o.__r;
    if (!this.skip.has(o)) {
      if (!r) o.__r = { t: this.tick, in: o.parent, p0: o.position.clone(), p1: o.position.clone(), q0: o.quaternion.clone(), q1: o.quaternion.clone(), s0: o.scale.clone(), s1: o.scale.clone() };
      else {
        const seen = r.t === this.tick - 1 && r.in === o.parent; r.t = this.tick; r.in = o.parent; const dp = !r.p1.equals(o.position), dq = !r.q1.equals(o.quaternion), ds = !r.s1.equals(o.scale);
        // appena ricomparso, passato in mano a un altro o fermo: parte da dov'è adesso
        r.p0.copy(seen ? r.p1 : o.position); r.q0.copy(seen ? r.q1 : o.quaternion); r.s0.copy(seen ? r.s1 : o.scale); if (dp) r.p1.copy(o.position); if (dq) r.q1.copy(o.quaternion); if (ds) r.s1.copy(o.scale);
        if (seen && (dp || dq || ds) && o.matrixAutoUpdate && r.p0.distanceToSquared(r.p1) < JUMP) { if (Math.abs(r.q0.dot(r.q1)) < 0.5) r.q0.copy(r.q1); this.moved.push(o); }
      }
    }
    for (const c of o.children) this.walk(c as Obj);
  }
  /** a = 0 è il passo prima, 1 quello appena calcolato. */
  apply(a: number) { if (a >= 1) return; for (const o of this.moved) { const r = o.__r!; o.matrix.compose(P.lerpVectors(r.p0, r.p1, a), Q.slerpQuaternions(r.q0, r.q1, a), S.lerpVectors(r.s0, r.s1, a)); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; } }
  restore() { for (const o of this.moved) o.matrixAutoUpdate = true; }
}
