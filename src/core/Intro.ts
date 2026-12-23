// Prologo: quindici secondi per spiegare come si finisce chiusi in un mobilificio. Scenografia, regia e montaggio in un file solo.
import * as THREE from 'three';
import { G } from './ctx';
import { T } from './i18n';
import { angDiff, clamp, lerp, smooth } from './util';
import { Kit, C, F } from '../levels/Kit';
import { Shape, mesh } from '../graphics/Shape';
import type { Level, Theme } from '../levels/LevelBuilder';
import { $, el, tap } from '../ui/HUD';
import { ICON } from '../ui/icons';

const base = { sunDir: [-7, 14, 11] as [number, number, number], music: 'muzak' };
const SERA: Theme = { ...base, bg: 0xf0a878, sky: 0xffe8d0, ground: 0xb09a90, hemi: 1.75, sun: 0xffd9a8, sunI: 2.3 };
const GIORNO: Theme = { ...base, bg: 0x3a3340, sky: 0xfff4e0, ground: 0xb8a690, hemi: 1.8, sun: 0xffeccb, sunI: 2.1 };
const NOTTE: Theme = { ...base, bg: 0x141a33, sky: 0x9fb4ff, ground: 0x3c4060, hemi: 0.95, sun: 0xa9bcff, sunI: 0.7 };
const BUIO: Theme = { ...base, bg: 0x090b14, sky: 0x7f90d8, ground: 0x2a2c44, hemi: 0.42, sun: 0x8fa4ff, sunI: 0, lamp: 17 };
/** punto di vista: posizione, bersaglio, apertura */
type View = [number, number, number, number, number, number, number];
interface Foe { root: THREE.Group; eyes: THREE.Object3D | null; a: number; to: number; from: number; t: number; hop: number }
const ZI = -40;

function set() {
  const b = new Kit(10, '', '', SERA);
  // ── fuori: la facciata ──
  b.at(0, 0, 0); b.floor(-26, 5.2, 26, 16, { st: 'asphalt', c: [0x5a6070], side: 0x3c404a }); b.floor(-26, -3.2, 26, 5.2, { st: 'stone', c: [0xd9cfbd, 0xcbbfa9], y: 0.02 }); for (let i = -6; i < 7; i++) b.paint(i * 3.2 - 0.06, 7, i * 3.2 + 0.06, 11.4, C.white);
  const wall = 0xf3e6cb; for (const s of [-1, 1]) b.wall(s < 0 ? -26 : 1.75, -0.4, s < 0 ? -1.75 : 26, -0.4, { h: 7.4, c: wall, tex: 'paint' }); b.deco(new Shape().box(3.6, 4.3, 0.3, wall, 0, 0, 0, { b: 0.01 }).build(), 0, -0.4, { y: 3.05 });
  b.deco(new Shape().box(52, 1.7, 0.3, C.red, 0, 0, 0, { b: 0.03 }).box(52, 0.16, 0.42, C.white, 0, -0.16, 0, { b: 0.02 }).box(52, 0.16, 0.42, C.white, 0, 1.7, 0, { b: 0.02 }).build(), 0, -0.1, { y: 4.4 }); b.text('IPERARREDO', 0, 5.25, 0.08, 9.4, 1.45, { bg: '#e5383b', fg: '#fff', glow: true });
  const glass = [-10.4, -5, 5, 10.4].map((x) => { b.deco(new Shape().box(4.2, 2.9, 0.2, C.teal, 0, 0, 0, { b: 0.05 }).box(3.8, 2.5, 0.1, 0x20263a, 0, 0.2, 0.08, { b: 0.01 }).build(), x, -0.2, { y: 0.55 }); return b.obj(new Shape().box(3.7, 2.4, 0.04, 0xffe0a0, 0, 0, 0, { g: 0.85, b: 0.005 }).box(1.7, 0.75, 0.06, 0xa86a3a, -0.6, 0, 0.01, { g: 0.3, b: 0.05 }).box(1.7, 0.5, 0.05, 0xa86a3a, -0.6, 0.6, 0.01, { g: 0.3, b: 0.05 }).box(0.06, 1.4, 0.05, 0x7a4a2a, 1.1, 0, 0.01, { g: 0.3 }).cone(0.34, 0.5, 0xc9563c, 1.1, 1.3, 0.02, { g: 0.6, seg: 12 }).build(), x, 0.8, -0.02, false); });
  for (const x of [-7.7, -2.5, 2.5, 7.7]) b.prop(F.topiary(1), x, 0.7); b.prop(F.trolley(C.blue), 7.2, 3.2, { r: 0.5 }).prop(F.trolley(C.red), 8.6, 3.9, { r: -0.7 });
  const inside = b.obj(new Shape().box(3.5, 3.05, 0.05, 0xffe9b8, 0, 0, 0, { g: 0.8, b: 0.005 }).build(), 0, 0, -3, false);
  const doors = [-1, 1].map((s) => b.obj(new Shape().box(1.72, 2.95, 0.07, 0x9fd6e8, 0, 0, 0, { g: 0.35, b: 0.02 }).box(0.07, 2.95, 0.1, C.white, -s * 0.84, 0, 0, { b: 0.01 }).box(0.07, 0.5, 0.12, C.greyD, -s * 0.66, 1, 0.02).build(), s * 0.87, 0.02, -0.72, false));
  const ribs = new Shape(); for (let i = 0; i < 12; i++) ribs.box(3.5, 0.24, 0.1 + (i % 2) * 0.04, i % 2 ? 0x8a94a6 : 0x717b8d, 0, -0.26 * (i + 1), 0, { b: 0.02, t: 'metal' }); const shut = b.obj(ribs.build(), 0, 3.1, -0.2); shut.scale.y = 0.02;
  const sign = new THREE.Group(); sign.position.set(0, 3.55, 0.6); b.L.root.add(sign); sign.add(mesh(b.L.own(new Shape().box(2.2, 0.92, 0.07, C.white, 0, -1.1, 0, { b: 0.04 }).box(0.04, 0.5, 0.04, C.black, -0.8, -0.2, 0).box(0.04, 0.5, 0.04, C.black, 0.8, -0.2, 0).build()))); const face = (t: string, bg: string, back: boolean) => { const m = b.text(t, 0, 0, 0, 2.04, 0.76, { bg, fg: '#fff', glow: true }); m.removeFromParent(); m.position.set(0, -0.64, back ? -0.045 : 0.045); m.rotation.y = back ? Math.PI : 0; sign.add(m); }; face('OPEN', '#12a05a', false); face('CLOSED!', '#e5383b', true);
  // ── dentro: il soggiorno in esposizione ──
  b.at(0, ZI, 0); b.room(-15, -4.4, 12, 7, { st: 'herring', c: [C.woodL, 0xd9a868, 0xcf9a5c], wall: 0x86c5bf, hN: 5, S: '-', E: '-', W: '-' }); b.rug(-3, -2.4, 3, 2, { c: [C.red, C.white], st: 'gingham' }); b.text('SOGGIORNI', -4.4, 3.9, -4.36, 3.4, 0.8, { bg: '#e5383b', fg: '#fff' }); b.deco(F.picture(C.teal, C.yellow, 1.3, 0.95), 0.1, -4.4, { y: 2.2 }).deco(F.picture(C.red, C.navy, 1.1, 0.8), 4.4, -4.4, { y: 2.4 }); b.deco(F.shelf(2.2, 3, 0.6, C.white, 5), -6.6, -4).deco(F.shelf(2.2, 2.6, 0.6, C.red, 8), 6.6, -4).deco(F.plant(0), 8, -2.6).deco(F.plant(1), -8.2, -1.6);
  b.arrow(-6.6, 1.3, 'E', C.yellow, 0, 1.2); b.arrow(-4.4, 1.3, 'E', C.yellow, 0, 1.2); b.text('PROVAMI!', 1.75, 1.35, -0.4, 0.95, 0.42, { bg: '#ffcc3d', fg: '#e5383b' }); b.deco(new Shape().cyl(0.025, 0.025, 1.15, C.metal, 0, 0, 0, { seg: 6 }).cyl(0.2, 0.22, 0.05, C.black, 0, 0, 0, { seg: 12 }).build(), 1.75, -0.43);
  const foes: Foe[] = [], foe = (g: THREE.BufferGeometry, x: number, z: number, a: number, y: number, dz: number, gap = 0.16, r = 0.085) => { const o = new THREE.Group(); o.position.set(x, 0, ZI + z); o.rotation.y = a; o.add(mesh(g)); let e: THREE.Object3D | null = null; if (y) { const s = new Shape(); for (const k of [-1, 1]) s.ball(r, 0xfffbe0, k * gap, 0, 0, { g: 1, seg: 12, s: [1, 1, 0.45] }).ball(r * 0.48, C.black, k * gap, -r * 0.1, r * 0.34, { seg: 8, s: [1, 1, 0.5] }).box(r * 2.1, r * 0.5, r * 0.7, C.black, k * gap, r * 0.72, r * 0.1, { rz: k * 0.42, b: 0.01 }); e = mesh(b.L.own(s.build()), false); e.position.set(0, y, dz); e.visible = false; o.add(e); } b.L.root.add(o); const f = { root: o, eyes: e, a, to: Math.atan2(-x, -1.1 - z), from: a, t: -1, hop: 0 }; foes.push(f); return f; };
  const sofa = foe(F.sofa(C.blue, 2.4), 0, -1.1, 0, 0.36, 0.56, 0.3, 0.13); b.solid(-1.2, -1.5, 1.2, -0.6, 0, 0.5);
  foe(F.armchair(C.yellow), -3, -0.7, 0.35, 0.72, 0.5); foe(F.officeChair(C.teal), 3.1, 0.5, 0.9, 0.86, 0.02); foe(F.lampFull(C.red), 2.5, -2.4, 2.6, 0, 0); foe(F.wardrobe(1.7, 2.7, C.walnut), -3.7, -3.2, 0, 2.05, 0.5, 0.3, 0.13); foe(F.gclock(), 3.9, -3, -0.2, 2.02, 0.38, 0.17, 0.1); foe(F.bear(1.1, 0xb07a4a), -4.7, 0.3, 0.9, 0, 0); foe(F.stool(C.orange), 2.2, 2.3, 0, 0, 0); foe(F.chair(C.woodL, C.red), -2.3, 2.7, 0.5, 0, 0); foe(F.lampFull(C.teal), -5.9, -2.2, 3.4, 0, 0); foe(F.dummy(C.purple, 1), 5.6, -1.4, 0.4, 0, 0);
  const zeds = [0, 1, 2].map((i) => { const k = 0.34 + i * 0.12, m = b.obj(new Shape().box(0.8, 0.17, 0.1, C.white, 0, 0.8, 0, { g: 1 }).box(0.8, 0.17, 0.1, C.white, 0, 0, 0, { g: 1 }).push(0, 0.48, 0, 0, 0, -0.78).box(0.17, 1, 0.09, C.white, 0, -0.5, 0, { g: 1 }).pop().build(), 0, 0, 0, false); m.scale.setScalar(k); m.visible = false; return m; });
  return { L: b.finish(), glass, inside, doors, shut, sign, foes, sofa, zeds };
}

/** Recita il prologo (dopo aver smontato la scena precedente con `strike`) e chiama `done` a schermo coperto. Si può saltare dopo mezzo secondo. */
export function playIntro(strike: () => void, level: (L: Level) => void, done: () => void | Promise<void>): () => void {
  strike(); const S = set(), L = S.L, P = G.player; level(L); let over = false;
  const ui = el('div', 'cine', `<i></i><i></i><p></p><button>${T('Salta')}${ICON.skip}</button><div class="logo">CLOSED!</div>`), cap = ui.querySelector('p')!; $('ui').append(ui);
  const say = (t: string, voice = false) => { cap.classList.remove('in'); cap.classList.toggle('voice', voice); cap.textContent = T(t); void cap.offsetWidth; cap.classList.add('in'); if (voice) G.audio.sfx('bell'); };
  const end = (logo: boolean) => {
    if (over) return; over = true; if (!logo) G.wits.skipped = true; removeEventListener('keydown', key, true); ui.classList.add('fin'); if (logo) { ui.classList.add('slam'); G.audio.sfx('slam'); G.audio.sfx('laugh'); G.haptics.play('squash'); }
    setTimeout(() => { G.cam.cine = null; P.speedMul = 1; void Promise.resolve(done()).then(() => { ui.classList.add('out'); setTimeout(() => ui.remove(), 420); }); }, logo ? 1250 : 160);
  };
  let t0 = performance.now(); const key = (e: KeyboardEvent) => { if ([' ', 'Enter', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); if (performance.now() - t0 > 500) end(false); } }; addEventListener('keydown', key, true); tap(ui.querySelector('button')!, () => end(false));
  // ── macchina da presa e attori, un passo alla volta ──
  const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 40 }; let A: View = [0, 0, 0, 0, 0, 0, 40], B = A, ct = 0, cd = 1; const shot = (a: View, z: View, d: number) => { A = a; B = z; ct = 0; cd = d; look(); G.cam.focus.copy(cam.l); }; G.cam.cine = cam;
  const look = () => { const k = smooth(clamp(ct / cd, 0, 1)), v = A.map((q, i) => lerp(q, B[i], k)); cam.p.set(v[0], v[1], v[2]); cam.l.set(v[3], v[4], v[5]); cam.fov = v[6]; };
  let open = 0, shutK = 0, flip = -1, z = -1; const wake = (f: Foe) => { f.from = f.root.rotation.y; f.t = 0; G.audio.sfx('creak', 0.8); };
  L.tickers.push((dt) => {
    ct += dt; look(); const d = smooth(clamp(open, 0, 1)); S.doors[0].position.x = -0.87 - d * 1.66; S.doors[1].position.x = 0.87 + d * 1.66; if (shutK > 0) { shutK = Math.min(1, shutK + dt * 2.6); S.shut.scale.y = Math.max(0.02, shutK * shutK); }
    if (flip >= 0) { flip += dt; const k = clamp(flip / 0.42, 0, 1); S.sign.rotation.y = Math.PI * smooth(k) + (k >= 1 ? Math.sin((flip - 0.42) * 13) * 0.28 * Math.exp(-(flip - 0.42) * 4) : 0); }
    for (const f of S.foes) { if (f.t >= 0) { f.t += dt; const k = clamp(f.t / 0.34, 0, 1); if (f !== S.sofa) f.root.rotation.y = f.from + angDiff(f.from, f.to) * smooth(k); f.root.position.y = Math.sin(k * Math.PI) * 0.16; if (f.eyes) { f.eyes.visible = f.t > 0.3; const q = clamp((f.t - 0.3) / 0.14, 0.05, 1), bl = f.t % 2.3 > 2.18 ? 0.1 : 1; f.eyes.scale.y = q * bl; } } if (f.hop > 0) { f.hop = Math.max(0, f.hop - dt / 0.26); const a = f.root.rotation.y; f.root.position.y = Math.sin(f.hop * Math.PI) * 0.22; f.root.position.x += Math.sin(a) * dt * 1.7; f.root.position.z += Math.cos(a) * dt * 1.7; } }
    if (z >= 0) { z += dt; S.zeds.forEach((m, i) => { const q = (z * 0.55 + i * 0.36) % 1.1; m.visible = q < 1 && z > i * 0.5; m.position.set(-0.75 - q * 0.5 + Math.sin(q * 7 + i) * 0.12, 1.15 + q * 1.5, ZI - 0.7); m.scale.setScalar(0.2 + q * 0.32); m.rotation.z = Math.sin(q * 5) * 0.25; }); } else for (const m of S.zeds) m.visible = false;
  });
  const go = (x: number, zz: number, a: number) => { P.place(x, 0.02, zz, a); P.state = 'lock'; P.auto = null; P.pose = 'run'; P.safe = 999; }, walk = (x: number, zz: number) => { const l = Math.hypot(x, zz); P.auto = { x: x / l, z: zz / l }; };
  P.hero.setHat(''); P.hero.setTool(null); P.speedMul = 0.6; G.game.theme(SERA); go(-7.6, 3.1, Math.PI / 2); shot([-2.6, 3.4, 15.5, -0.9, 2.3, 0, 42], [0.5, 2.5, 10.4, 0, 1.75, 0, 40], 3.6);
  return () => { t0 = performance.now(); G.audio.music('prologo'); G.game.run(function* () {
    // 1. fuori, sera
    say('Ore 19:40. Ti serviva solo una lampadina.'); walk(1, -0.12); yield () => P.pos.x > -2.2; G.audio.sfx('door'); for (let i = 0; i < 16; i++) { open += 1 / 16; if (P.pos.x > -0.35) walk(0.1, -1); yield 0; } yield () => { if (P.pos.x > -0.35) walk(0.05, -1); return P.pos.z < -1.2; };
    // 2. dentro, il divano
    G.game.theme(GIORNO); go(-6.6, ZI + 1.3, Math.PI / 2); shot([2.4, 2.5, ZI + 7.4, -1.4, 1.2, ZI - 1, 42], [1.1, 2, ZI + 5.4, -0.1, 0.95, ZI - 1.1, 38], 3.4); walk(1, 0); yield 0.5; say('Poi hai visto un divano.'); yield () => P.pos.x > -0.25; P.auto = null; P.vel.set(0, 0, 0); P.face = Math.PI; P.hero.squash = 1.35; G.audio.sfx('blip'); yield 0.55;
    G.audio.sfx('jump'); P.onGround = false; P.vel.y = 6.6; let n = 0; while (!P.onGround || n < 6) { P.vel.x = (0.15 - P.pos.x) * 2; P.vel.z = Math.max(-6.2, (ZI - 1.1 - P.pos.z) * 9); n++; yield 0; if (n > 90) break; } P.vel.set(0, 0, 0); P.pos.set(0.15, 0.5, ZI - 1.14); G.audio.sfx('thud'); P.face = Math.PI / 2; P.pose = 'sleep'; S.sofa.root.scale.y = 0.86; yield 0.12; S.sofa.root.scale.y = 1; say('“Cinque minuti e vado.”'); z = 0; yield 1.7;
    // 3. fuori, l'orario di chiusura
    G.game.theme(NOTTE); S.inside.visible = false; open = 0; shot([1.5, 2.2, 6.4, 0, 2.5, 0, 38], [0.5, 2.5, 4.9, 0, 2.75, 0, 34], 2.4); say('Ore 21:00. Il negozio chiude. Tu no.'); yield 0.35; for (const i of [0, 3, 1, 2]) { S.glass[i].visible = false; G.audio.sfx('clack'); yield 0.12; } shutK = 0.05; G.audio.sfx('gate'); yield 0.36; G.audio.sfx('slam'); G.cam.shake(0.5); yield 0.1; flip = 0; G.audio.sfx('whip'); yield 0.4; G.audio.sfx('bonk'); G.audio.music(null); yield 0.95;
    // 4. dentro, al buio
    G.game.theme(BUIO); G.audio.sfx('tapestop'); G.audio.sfx('dark'); G.audio.music('buio'); P.pos.set(0.15, 0.5, ZI - 1.14); P.prev.copy(P.pos); shot([0.4, 3.2, ZI + 7.6, 0, 1.1, ZI - 1.4, 42], [0, 1.5, ZI + 3.9, 0, 0.95, ZI - 1.1, 38], 4.4); yield 0.45; say('Attenzione: in negozio è rimasto un cliente.', true); for (const i of [1, 4, 2, 5, 3, 6, 10, 9, 7, 8]) { wake(S.foes[i]); yield 0.17; } yield 0.45; say('Finalmente.', true); for (let i = 0; i < 2; i++) { for (const f of S.foes) if (f !== S.sofa) f.hop = 1; yield 0.26; G.audio.sfx('thud'); G.cam.shake(0.22); yield 0.24; }
    // 5. anche il divano
    z = -1; G.audio.sfx('growl'); S.sofa.t = 0; yield 0.75; G.audio.music(null); S.sofa.root.scale.y = 1.25; G.audio.sfx('launch'); P.pose = 'tumble'; P.onGround = false; P.vel.y = 6.4; for (let i = 0; i < 26; i++) { P.vel.z = 8.4; P.vel.x = -0.5; S.sofa.root.scale.y = 1 + 0.25 * Math.max(0, 1 - i / 14); yield 0; } end(true);
  }, true); };
}
