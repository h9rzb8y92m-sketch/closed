// Costruttore di geometrie low-poly: ogni mobile diventa UNA sola geometria con colori per vertice,
// quindi una sola draw call. L'attributo `glow` rende alcune parti auto-luminose senza un secondo materiale.
import * as THREE from 'three';
import { TEX_BUMP, TEX_ID, TEX_SCALE, TexName, detailTexture } from './Tex';

export interface Opt {
  rx?: number; ry?: number; rz?: number;
  /** smusso dei box */ b?: number;
  /** 0..1 auto-illuminazione */ g?: number;
  /** scala non uniforme */ s?: [number, number, number];
  /** segmenti per forme tonde */ seg?: number;
  /** intensità della sfumatura verticale (0 = piatta) */ sh?: number;
  /** angolo iniziale / ampiezza per cilindri e tori parziali */ a0?: number; al?: number;
  /** cilindro aperto */ open?: boolean;
  /** materiale della texture; se manca lo decide il colore o la forma */ t?: TexName;
}

const _c = new THREE.Color();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();

/** segno di riconoscimento delle pareti dentro l'attributo del materiale */
const WALL = 512;
/** Colori della tavolozza che dicono già di che materiale sono fatti. */
export const COLOR_TEX = new Map<number, TexName>();
/** Box semplice senza fondo (10 triangoli): per lo sfondo lontano. */
function plainBox(w: number, h: number, d: number): Float32Array[] {
  const a = w / 2, b = h / 2, c = d / 2, P: number[] = [], N: number[] = [], q = (p: number[][], n: number[]) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p[i]); N.push(...n); } };
  q([[-a, b, c], [a, b, c], [a, b, -c], [-a, b, -c]], [0, 1, 0]); q([[-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]], [0, 0, 1]); q([[a, -b, -c], [-a, -b, -c], [-a, b, -c], [a, b, -c]], [0, 0, -1]); q([[a, -b, c], [a, -b, -c], [a, b, -c], [a, b, c]], [1, 0, 0]); q([[-a, -b, -c], [-a, -b, c], [-a, b, c], [-a, b, -c]], [-1, 0, 0]);
  return [new Float32Array(P), new Float32Array(N)];
}

/** Box smussato con normali piatte: 44 triangoli, look da giocattolo di legno. */
function chamferBox(w: number, h: number, d: number, b: number): Float32Array[] {
  const P: number[] = [], N: number[] = [];
  const hw = w / 2, hh = h / 2, hd = d / 2;
  b = Math.min(b, hw * 0.95, hh * 0.95, hd * 0.95);
  const poly = (pts: number[][]) => {
    const [a, q, c] = pts;
    const ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let cx = 0, cy = 0, cz = 0;
    for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
    const flip = nx * cx + ny * cy + nz * cz < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; pts = pts.slice().reverse(); }
    for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); }
  };
  const fx = (x: number, y: number, z: number) => [x * hw, y * (hh - b), z * (hd - b)];
  const fy = (x: number, y: number, z: number) => [x * (hw - b), y * hh, z * (hd - b)];
  const fz = (x: number, y: number, z: number) => [x * (hw - b), y * (hh - b), z * hd];
  for (const s of [-1, 1]) {
    poly([fx(s, -1, -1), fx(s, 1, -1), fx(s, 1, 1), fx(s, -1, 1)]);
    poly([fy(-1, s, -1), fy(1, s, -1), fy(1, s, 1), fy(-1, s, 1)]);
    poly([fz(-1, -1, s), fz(1, -1, s), fz(1, 1, s), fz(-1, 1, s)]);
    for (const t of [-1, 1]) {
      poly([fx(s, t, -1), fx(s, t, 1), fy(s, t, 1), fy(s, t, -1)]);
      poly([fx(s, -1, t), fx(s, 1, t), fz(s, 1, t), fz(s, -1, t)]);
      poly([fy(-1, s, t), fy(1, s, t), fz(1, s, t), fz(-1, s, t)]);
      for (const u of [-1, 1]) poly([fx(s, t, u), fy(s, t, u), fz(s, t, u)]);
    }
  }
  return [new Float32Array(P), new Float32Array(N)];
}

export class Shape {
  pos: number[] = []; nor: number[] = []; col: number[] = []; glo: number[] = []; tx: number[] = [];
  /** materiale predefinito del modello */ mat: TexName | null = null; private ax = 0; /** i pezzi aggiunti ora sono parete: si aprono davanti al giocatore */ wall = false;
  /** offset/rotazione applicati a tutte le parti successive */
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];

  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sc = 1) {
    const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sc, sc, sc));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    return this;
  }
  pop() { this.stack.pop(); return this; }

  private emit(P: ArrayLike<number>, N: ArrayLike<number>, color: number, x: number, y: number, z: number, o: Opt, h: number) {
    _c.set(color);
    const [sx, sy, sz] = o.s ?? [1, 1, 1];
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), _s.set(sx, sy, sz));
    _m.premultiply(this.stack[this.stack.length - 1]);
    _nm.getNormalMatrix(_m);
    // asse più lungo del pezzo, ruotato con lui: ci corre la venatura
    _n.set(this.ax === 0 ? 1 : 0, this.ax === 1 ? 1 : 0, this.ax === 2 ? 1 : 0).applyMatrix3(_nm); const qx = Math.abs(_n.x), qy = Math.abs(_n.y), qz = Math.abs(_n.z), T = TEX_ID[o.t ?? COLOR_TEX.get(color) ?? this.mat ?? 'paint'] * 4 + (qy > qx && qy > qz ? 1 : qz > qx ? 2 : 0) + (this.wall ? WALL : 0);
    const g = o.g ?? 0, sh = g > 0.5 ? 0 : o.sh ?? 0.16;
    for (let i = 0; i < P.length; i += 3) {
      const t = h > 0 ? P[i + 1] / h + 0.5 : 1;
      const k = 1 - sh + sh * t;
      _v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(_m);
      _n.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z); this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(_c.r * k, _c.g * k, _c.b * k); this.glo.push(g); this.tx.push(T);
    }
    return this;
  }
  private geo(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, o: Opt, h: number) {
    const q = g.index ? g.toNonIndexed() : g;
    this.emit(q.attributes.position.array, q.attributes.normal.array, c, x, y, z, o, h);
    g.dispose(); if (q !== g) q.dispose();
    return this;
  }
  /** Box con base a quota y. */
  box(w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    this.ax = h >= w && h >= d ? 1 : d > w ? 2 : 0; const [P, N] = o.b === -1 ? plainBox(w, h, d) : chamferBox(w, h, d, o.b ?? Math.min(0.05, w * 0.18, h * 0.18, d * 0.18));
    return this.emit(P, N, c, x, y + h / 2, z, o, h);
  }
  /** Cilindro/tronco di cono con base a quota y. */
  cyl(rt: number, rb: number, h: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    this.ax = 1; return this.geo(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 14, 1, !!o.open, o.a0 ?? 0, o.al ?? Math.PI * 2), c, x, y + h / 2, z, o, h);
  }
  cone(r: number, h: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) { return this.cyl(0.001, r, h, c, x, y, z, o); }
  /** Sfera centrata in y. */
  ball(r: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    const seg = o.seg ?? 14;
    return this.geo(new THREE.SphereGeometry(r, seg, Math.max(seg < 8 ? 4 : 6, Math.round(seg * 0.7))), c, x, y, z, o, r * 2);
  }
  /** Mezza sfera (cupola) con base a quota y. */
  dome(r: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    const seg = o.seg ?? 14;
    return this.geo(new THREE.SphereGeometry(r, seg, Math.max(4, seg >> 1), 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o, r * 2);
  }
  torus(R: number, r: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    return this.geo(new THREE.TorusGeometry(R, r, 7, o.seg ?? 18, o.al ?? Math.PI * 2), c, x, y, z, o, 0);
  }
  /** Poliedro sfaccettato (rocce, cespugli). */
  gem(r: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) { return this.geo(new THREE.IcosahedronGeometry(r, 0), c, x, y, z, o, r * 2); }
  /** Rettangolo piatto rivolto verso l'alto. */
  quad(x0: number, z0: number, x1: number, z1: number, y: number, c: number, o: Opt = {}) {
    const P = [x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0];
    const N = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    this.ax = z1 - z0 > x1 - x0 ? 2 : 0; return this.emit(P, N, c, 0, y, 0, { sh: 0, ...o }, 0);
  }
  /** Cornice piatta: rettangolo w×d a cui manca il rettangolo interno iw×id. Con le cornici un tappeto è un solo strato e non può sfarfallare. */
  frame(w: number, d: number, iw: number, id: number, y: number, c: number, x = 0, z = 0, o: Opt = {}) {
    const a = w / 2, b = d / 2, e = iw / 2, f = id / 2; if (iw <= 0 || id <= 0) return this.quad(x - a, z - b, x + a, z + b, y, c, o);
    return this.quad(x - a, z - b, x + a, z - f, y, c, o).quad(x - a, z + f, x + a, z + b, y, c, o).quad(x - a, z - f, x - e, z + f, y, c, o).quad(x + e, z - f, x + a, z + f, y, c, o);
  }
  /** Corona circolare piatta (con r0 = 0 è un disco). */
  ring(r0: number, r1: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) { return this.geo(r0 > 0 ? new THREE.RingGeometry(r0, r1, o.seg ?? 28) : new THREE.CircleGeometry(r1, o.seg ?? 28), c, x, y, z, { rx: -Math.PI / 2, sh: 0, ...o }, 0); }
  /** Disco piatto rivolto verso l'alto. */
  disc(r: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    return this.geo(new THREE.CircleGeometry(r, o.seg ?? 20), c, x, y, z, { rx: -Math.PI / 2, sh: 0, ...o }, 0);
  }
  /** Poligono 2D estruso (stelle, ali, triangoli). */
  extrude(pts: [number, number][], depth: number, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: (o.b ?? 0) > 0, bevelSize: o.b ?? 0, bevelThickness: o.b ?? 0, bevelSegments: 1, steps: 1 });
    return this.geo(g, c, x, y, z, o, 0);
  }
  /** Aggiunge una geometria già costruita, trasformata: serve a fondere gli arredi statici. */
  merge(g: THREE.BufferGeometry, m: THREE.Matrix4) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, G = g.attributes.glow.array, X = g.attributes.tx.array;
    _nm.getNormalMatrix(m);
    for (let i = 0; i < P.length; i += 3) {
      _v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m);
      _n.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z); this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(C[i], C[i + 1], C[i + 2]);
    }
    const e = m.elements, turn = Math.abs(e[2]) > Math.abs(e[0]); // rotazione di circa 90°: x e z si scambiano
    for (let i = 0; i < G.length; i++) { this.glo.push(G[i]); const t = X[i], a = t & 3; this.tx.push(turn && a !== 1 ? t - a + (a ? 0 : 2) : t); }
    return this;
  }
  get empty() { return this.pos.length === 0; }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('glow', new THREE.Float32BufferAttribute(this.glo, 1));
    g.setAttribute('tx', new THREE.Float32BufferAttribute(this.tx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Materiale unico: Lambert opaco, colori per vertice, parti luminose, texture a tre proiezioni con rilievo. */
/** Spaccato: ciò che sta tra la camera e il giocatore si apre. Le pareti si abbassano in curva, nei mobili alti si apre un oblò dal bordo netto (niente retino: sfrigolava a ogni passo). */
export const CUT = { hero: { value: new THREE.Vector4(0, -99, 0, 0) }, eye: { value: new THREE.Vector3() } };
/** Nitidezza delle texture: x = quanti livelli di sfocatura in più, y = forza del rilievo (0 lo spegne e risparmia due letture su tre, vedi Detail), z = quanto resta del rilievo dove la texture è più fitta dei pixel. */
export const LOOK = { value: new THREE.Vector3(0.7, 1, 0.4) };
const CUT_FRAG = `float cAl = 1., cRim = 0.; {
vec2 cD = uEye.xz - uHero.xz; float cL = max(.001, length(cD)), cS = dot(vWp.xz - uHero.xz, cD / cL), cT = (uEye.y - uHero.y - .3) / max(.05, uEye.y - vWp.y);
vec2 cG = (uEye.xz + (vWp.xz - uEye.xz) * cT - uHero.xz); float cF = smoothstep(.1, .75, cS) * uHero.w;
if (vTx > 511.5) { if (vWp.y > uHero.y + mix(14., .42, smoothstep(-.2, .85, cS) * uHero.w)) discard; }
else { if (vWp.y > uHero.y + .45) { float cE = length(cG / vec2(1.55, 1.95)) - mix(-.2, 1., cF), cW = max(fwidth(cE), .0001); cAl = clamp(cE / cW + .5, 0., 1.); if (cAl < .02) discard; cRim = 1. - smoothstep(.035, .035 + cW * 1.5, cE); } }
}`;
// Ombre: il filtro di serie di three pesca i campioni con un rumore legato ai pixel dello schermo, e i bordi sfrigolano appena la camera si muove. Qui i campioni sono fissi.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/\/\/ Use IGN to rotate[\s\S]*?\) \* 0\.2;/, `vec3 sq = shadowCoord.xyz; vec2 sr = radius * .75;
				if ( shadowRadius < .5 ) shadow = texture( shadowMap, sq ); /* dettagli ridotti: un campione solo */ else shadow = ( texture( shadowMap, sq + vec3( sr.x, sr.y, 0. ) ) + texture( shadowMap, sq + vec3( - sr.x, sr.y, 0. ) ) + texture( shadowMap, sq + vec3( sr.x, - sr.y, 0. ) ) + texture( shadowMap, sq + vec3( - sr.x, - sr.y, 0. ) ) ) * 0.25;`);
export function makeStdMaterial(opts: THREE.MeshLambertMaterialParameters = {}, cut = false, kraft = false) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...opts });
  m.onBeforeCompile = (s) => {
    s.uniforms.dtl = { value: detailTexture() }; s.uniforms.dsc = { value: TEX_SCALE }; s.uniforms.dbp = { value: TEX_BUMP }; s.uniforms.uLk = LOOK; if (cut) { s.uniforms.uHero = CUT.hero; s.uniforms.uEye = CUT.eye; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; attribute float tx; varying float vGlow; flat varying float vTx; varying vec3 vOp; varying vec3 vOn; varying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vTx = tx; vOp = position; vOn = normal; vWp = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray dtl; uniform float dsc[${TEX_SCALE.length}]; uniform float dbp[${TEX_SCALE.length}]; uniform vec3 uLk; varying float vGlow; flat varying float vTx; varying vec3 vOp; varying vec3 vOn; varying vec3 vWp;${cut ? ' uniform vec4 uHero; uniform vec3 uEye;' : ''}`)
      .replace('#include <clipping_planes_fragment>', cut ? CUT_FRAG : '')
      .replace('#include <color_fragment>', `#include <color_fragment>
int tL = int(mod(vTx, 512.) * .25 + .01); float tA = mod(vTx + .01, 4.); vec3 tN = abs(vOn); vec2 tU;
if (tN.y > tN.x && tN.y > tN.z) tU = tA > 1.5 ? vOp.zx : vOp.xz; else if (tN.z > tN.x) tU = tA > .5 && tA < 1.5 ? vOp.yx : vOp.xy; else tU = tA > .5 && tA < 1.5 ? vOp.yz : vOp.zy;
// il rilievo si legge dalla pendenza della texture già filtrata, non dalla differenza fra pixel vicini: così il pavimento non sfarfalla quando la camera si muove
vec2 tS = tU * dsc[tL], tX = dFdx(tS), tY = dFdy(tS); float tP = sqrt(max(dot(tX, tX), dot(tY, tY))), tE = max(1. / 256., .75 * tP * exp2(uLk.x)), tF = float(tL); vec4 tD = texture(dtl, vec3(tS, tF), uLk.x);
vec2 tG = vec2(0.); if (uLk.y > 0.) tG = (vec2(texture(dtl, vec3(tS + vec2(tE, 0.), tF), uLk.x).a, texture(dtl, vec3(tS + vec2(0., tE), tF), uLk.x).a) - tD.a) / tE;
diffuseColor.rgb *= mix(vec3(1.), tD.rgb * 2., 1. - vGlow * .8);${kraft ? ' { float kL = dot(diffuseColor.rgb, vec3(.3, .59, .11)), kR = smoothstep(.35, .65, abs(fract(vWp.y * 9.) - .5) * 2.); diffuseColor.rgb = mix(vec3(.2, .115, .055), vec3(.66, .44, .23), smoothstep(.01, .34, kL)) * mix(.9, 1.06, kR); }' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (uLk.y > 0.) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection, hh = dbp[tL] * 1.6 * uLk.y * mix(1., uLk.z, smoothstep(.6, 2.2, tP * 256.)); normal = normalize(abs(dt) * normal - sign(dt) * hh * (dot(tG, tX) * r1 + dot(tG, tY) * r2)); }${cut ? '\nif (!gl_FrontFacing) { normal = normalize((viewMatrix * vec4(0., 1., .25, 0.)).xyz); diffuseColor.rgb = vec3(.86, .74, .58); } else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .84, .68), cRim); diffuseColor.a = cAl;' : ''}`)
      .replace('#include <envmap_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, vGlow);\n#include <envmap_fragment>');
  };
  if (cut) { m.alphaToCoverage = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } // bordi levigati dal multicampionamento; l'opacità della pagina non si tocca
  m.customProgramCacheKey = () => (cut ? 'std-cut' : kraft ? 'std-kraft' : 'std-tex');
  return m;
}
export const MAT = makeStdMaterial();
/** Tutto di cartone, qualunque colore avesse: per i sosia, che non si devono mai scambiare per il protagonista. */
export const MAT_KRAFT = makeStdMaterial({}, false, true);
/** Pareti e oggetti alti: si aprono quando coprirebbero il protagonista. */
export const MAT_CUT = makeStdMaterial({ side: THREE.DoubleSide }, true);
/** Sfondo del negozio: stesso materiale, più scuro, così il percorso resta leggibile. */
export const MAT_BACK = makeStdMaterial({ color: 0x8f95a3 });

export function mesh(g: THREE.BufferGeometry, cast = true, mat: THREE.Material = MAT) {
  const m = new THREE.Mesh(g, mat);
  m.castShadow = cast; m.receiveShadow = true;
  return m;
}
