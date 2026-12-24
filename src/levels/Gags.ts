// I numeri: scherzi costruiti a mano, ognuno con la sua preparazione e il suo ribaltamento. Nessuno si ripete uguale.
// Regola della casa: la prima volta sorprende, la seconda smentisce ciò che si crede di aver capito, dalla terza in poi c'è sempre una strada onesta.
import * as THREE from 'three';
import { C, F, G, type Kit } from './Kit';
import { Shape, mesh } from '../graphics/Shape';
import { Hero } from '../graphics/Hero';
import { clamp, inRect, rand, smooth, type Rect } from '../core/util';
import { T } from '../core/i18n';
import { textPanel } from './LevelBuilder';
import type { Pit } from '../entities/Traps';

const DTS = 1 / 60;
const alive = () => G.player.state === 'alive';
/** Zerbino con scritta: a volte dice la verità. */
export function mat(b: Kit, x: number, z: number, t = 'RESTI QUI') { b.deco(new Shape().box(1.7, 0.035, 1.1, 0x8a5a34, 0, 0, 0, { t: 'carpet', b: 0.01, sh: 0 }).box(1.5, 0.01, 0.9, 0xb98a4a, 0, 0.034, 0, { t: 'carpet', b: 0.004, sh: 0 }).build(), x, z); b.text(t, x, 0.058, z, 1.4, 0.5, { rx: -Math.PI / 2, bg: 'none', fg: '#4a2c18' }); }

// ───────────────────────── 1. LA FACCIATA ─────────────────────────
/** Una casa di cartone cade sul corridoio. L'altoparlante urla di scappare; lo zerbino dice di restare. La finestra passa esattamente lì. */
export function facade(b: Kit, x: number, z: number, zTop: number, w = 9.4) {
  const p = b.P(x, z), z0 = b.P(x, zTop).z, hw = p.z - z0, H = hw * 2 - 0.05, a = 0.78, g = new THREE.Group(), s = new Shape(), cl = 0xe7b04a, tr = C.white; mat(b, x, z);
  for (const [cx, cw] of [[-(w / 2 + a) / 2, w / 2 - a], [(w / 2 + a) / 2, w / 2 - a]]) for (let i = 0; i < 8; i++) s.box(cw, H / 8 - 0.02, 0.1, i % 2 ? cl : 0xdca43e, cx, (i * H) / 8, 0, { t: 'wood', b: 0.02 });
  s.box(a * 2, hw - a, 0.1, cl, 0, 0, 0, { t: 'wood' }).box(a * 2, H - hw - a, 0.1, cl, 0, hw + a, 0, { t: 'wood' }); for (const [X, Y, W, L] of [[0, hw - a - 0.14, a * 2 + 0.4, 0.16], [0, hw + a, a * 2 + 0.4, 0.16], [-a - 0.09, hw - a, 0.18, a * 2], [a + 0.09, hw - a, 0.18, a * 2]]) s.box(W, L, 0.2, tr, X, Y, 0.02, { b: 0.02 });
  for (const k of [-1, 1]) { s.box(0.62, a * 2, 0.08, C.teal, k * (a + 0.55), hw - a, 0.1, { t: 'wood' }); for (const X of [2.9]) s.box(1.2, 1.3, 0.06, 0x3a4660, k * X, hw - 0.5, 0.06, { b: 0.01 }).box(1.4, 0.12, 0.14, tr, k * X, hw - 0.62, 0.08).box(1.4, 0.12, 0.14, tr, k * X, hw + 0.8, 0.08); s.box(0.12, H, 0.3, C.woodD, k * (w / 2 - 0.7), 0, -0.2, { t: 'wood' }); }
  s.box(w + 0.4, 0.22, 0.4, C.red, 0, H, 0, { b: 0.04 }); g.add(mesh(b.L.own(s.build()))); g.position.set(p.x, p.y, z0 + 0.08); b.L.root.add(g); const box = b.L.addSolid({ x0: p.x - w / 2, x1: p.x + w / 2, z0: z0 - 0.4, z1: z0 + 0.12, y0: p.y - 0.5, y1: p.y + 5, on: true, tag: 'wall' }); void box;
  let st = 0, t = 0, n = 0; const down = () => st >= 3; b.L.resets.push(() => { st = 0; t = 0; g.rotation.x = 0; });
  b.L.tickers.push((dt) => {
    const P = G.player; t += dt; if (st === 0) { if (alive() && Math.abs(P.pos.y - p.y) < 1.2 && P.pos.x > p.x - 1.05 && P.pos.x < p.x + 3 && P.pos.z > z0) { st = 1; t = 0; G.audio.sfx('creak'); G.regia.say(n++ ? 'SCAPPI! Stavolta sul serio!' : 'SCAPPI!', 1.6); G.cam.shake(0.2); } }
    else if (st === 1) { g.rotation.x = Math.abs(Math.sin(t * 24)) * 0.035; if (t > 0.42) { st = 2; t = 0; G.audio.sfx('creak'); } }
    else if (st === 2) { const k = clamp(t / 0.42, 0, 1); g.rotation.x = k * k * (Math.PI / 2 - 0.02); if (k >= 1) { st = 3; t = 0; G.audio.sfx('slam'); G.audio.sfx('boom', 0.6); G.cam.shake(0.9); for (let i = 0; i < 9; i++) G.fx.dust(p.x + rand(-w / 2, w / 2), p.y + 0.2, z0 + rand(0, H), 6); const dx = P.pos.x - p.x, dz = P.pos.z - p.z, inside = Math.abs(dx) < w / 2 && P.pos.z > z0 && P.pos.z < z0 + H + 0.4 && P.pos.y < p.y + 1.2; if (inside && (Math.abs(dx) > a - 0.02 || Math.abs(dz) > a - 0.02)) P.kill('squash', 'Facciata di cartone', 0, 1); else if (inside && alive()) { P.hero.squash = 1.4; G.game.run(function* () { yield 0.5; G.audio.sfx('laugh', 0.6); G.regia.say('Doveva scappare. Ci ha rovinato la scena.', 2.8); }); } } }
  });
  return { down, get busy() { return st === 1 || st === 2; } };
}

// ───────────────────────── 2. L'ELIMINACODE FINTO ─────────────────────────
/** Identico a un numeretto vero. Stampa, applaude, morde. */
export function mimic(b: Kit, x: number, z: number, d = 0) {
  const p = b.P(x, z), g = new THREE.Group(), body = mesh(F.ticket()), jaw = mesh(b.L.own(new Shape().box(0.62, 0.16, 0.5, C.red, 0, 0, 0.12, { b: 0.05, t: 'plastic' }).build())); for (let i = 0; i < 5; i++) { const t = mesh(b.L.own(new Shape().cone(0.06, 0.16, C.white, 0, 0, 0, { seg: 5 }).build())); t.position.set(-0.22 + i * 0.11, 1.42, 0.3); t.rotation.x = Math.PI; t.visible = false; t.userData.tooth = true; g.add(t); }
  jaw.visible = false; const bd = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.75), new THREE.MeshBasicMaterial({ map: G.regia.tex })); bd.position.set(0, 1.98, 0.03); bd.rotation.x = -0.3; const fr = mesh(b.L.own(new Shape().box(1.12, 0.87, 0.06, C.walnut, 0, -0.435, -0.04).build())); fr.position.set(0, 1.98, 0); fr.rotation.x = -0.3; b.L.own(bd.geometry); b.L.own(bd.material as THREE.Material); g.add(body, jaw, bd, fr); g.position.set(p.x, p.y, p.z); g.rotation.y = d; b.L.root.add(g);
  const tag = b.text('ELIMINACODE VERO (giuro)', x, 1.05, z + 0.32, 1.25, 0.34, { bg: '#fffaf0', fg: '#c3171d' }); tag.visible = false; let n = 0, st = 0, t = 0; const bite = (on: boolean) => { jaw.visible = on; for (const c of g.children) if (c.userData.tooth) c.visible = on; };
  b.L.resets.push(() => { st = 0; t = 0; g.position.set(p.x, p.y, p.z); g.rotation.set(0, d, 0); g.scale.setScalar(1); bite(false); tag.visible = n > 0 && n < 3; });
  b.L.tickers.push((dt) => {
    const P = G.player, dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, r = Math.hypot(dx, dz); t += dt; if (Math.abs(P.pos.y - p.y) > 1.4) return;
    if (st === 0 && n < 3 && alive() && r < 2.3) { st = 1; t = 0; tag.visible = false; G.fx.confetti(g.position.x, p.y + 1.7, g.position.z); G.audio.sfx('checkpoint'); G.hud.say('Numeretto valido. Si avvicini pure.', 1.8); }
    else if (st === 1 && t > 0.75) { st = 2; t = 0; bite(true); G.audio.sfx('growl'); }
    else if (st === 2) { const k = Math.min(1, t / 0.5); g.rotation.y = Math.atan2(dx, dz); g.position.y = p.y + Math.abs(Math.sin(t * 13)) * 0.45; g.position.x += (dx / (r || 1)) * dt * 6.6 * k; g.position.z += (dz / (r || 1)) * dt * 6.6 * k; body.rotation.x = Math.sin(t * 22) * 0.16; if (alive() && r < 0.75) { n++; P.kill('grab', 'Eliminacode FINTÅ', dx, dz); st = 3; t = 0; } else if (t > 1.7) { st = 3; t = 0; n++; bite(false); G.regia.say('Peccato. Stampava così bene.', 2.4); } }
    else if (st === 0 && n >= 3 && r < 2.3 && t > 6) { t = 0; G.hud.say('Non la mordo più. Mi ha fatto venire il mal di pancia.', 2.6); }
  });
}

// ───────────────────────── 3. IL PIANO CON DUE VITI IN MENO ─────────────────────────
/** L'intero locale si inclina: la camera ruota, si scivola, i barattoli rotolano. Poi si inclina dall'altra parte. */
export function tilt(b: Kit, r: Rect, cans: [number, number][], force = 1.9) {
  const R = b.R(r), y = b.oy, zone = { r: R, y0: y - 0.5, y1: y + 2.5, kind: 'belt' as const, vx: 0, vz: 0 }; b.L.zones.push(zone); let dir = 1, t = 4, k = 0, told = 0;
  const L = cans.map(([x, z], i) => { const m = mesh(b.L.own(new Shape().cyl(0.36, 0.36, 0.62, [C.red, C.yellow, C.teal, C.purple][i % 4], 0, -0.31, 0, { seg: 14, t: 'metal' }).cyl(0.38, 0.38, 0.05, C.white, 0, -0.31, 0, { seg: 14 }).cyl(0.38, 0.38, 0.05, C.white, 0, 0.27, 0, { seg: 14 }).build())), p = b.P(x, z); m.rotation.x = Math.PI / 2; m.position.set(p.x, y + 0.37, p.z); b.L.root.add(m); return { m, x0: p.x, v: 0, c: 0 }; });
  b.L.resets.push(() => { t = 4; dir = 1; for (const q of L) { q.m.position.x = q.x0; q.v = 0; } }); b.L.leave.push(() => { G.cam.roll = 0; });
  b.L.tickers.push((dt) => {
    const P = G.player, on = inRect(P.pos.x, P.pos.z, R) && Math.abs(P.pos.y - y) < 2.5 && P.state !== 'dead'; k += ((on ? 1 : 0) - k) * (1 - Math.exp(-2.2 * dt)); G.cam.roll = -dir * 0.15 * k; zone.vx = on ? dir * force * k : 0; if (!on) return; if (!told) { told = 1; G.regia.say('Questo piano è stato montato con due viti in meno.', 3.2); }
    if ((t -= dt) < 0) { t = rand(4.5, 7); dir = -dir; G.audio.sfx('creak'); G.audio.sfx('rumble', 0.6); G.cam.shake(0.35); if (told === 1) { told = 2; G.regia.say('Abbiamo trovato una vite. L’abbiamo messa dall’altra parte.', 3.2); } }
    for (const q of L) { q.v += dir * 7.5 * dt; q.v *= 1 - 0.35 * dt; q.m.position.x += q.v * dt; if (q.m.position.x < R[0] + 0.5) { q.m.position.x = R[0] + 0.5; q.v = Math.abs(q.v) * 0.35; } if (q.m.position.x > R[2] - 0.5) { q.m.position.x = R[2] - 0.5; q.v = -Math.abs(q.v) * 0.35; } q.m.rotation.y += (q.v * dt) / 0.36; q.c -= dt; if (q.c < 0 && alive() && !P.sheltered && Math.abs(q.v) > 1.6 && P.circle(q.m.position.x, q.m.position.z, 0.4, y, y + 0.75)) { q.c = 1; P.stun(0.55, q.v * 1.1, 0); G.audio.sfx('bonk'); G.audio.sfx('smack'); G.regia.combo(); } }
  });
}

// ───────────────────────── 4. IL MANUALE CHE SA TUTTO ─────────────────────────
/** Istruzioni in quattro figure: la terza mostra come si morirà. Se sbaglia, si aggiorna con ciò che è successo davvero. */
export function manual(b: Kit, x: number, z: number, w = 4.8) {
  const h = w * 0.36, cv = document.createElement('canvas'); cv.width = 768; cv.height = 276; const c = cv.getContext('2d')!, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(w, h), m = new THREE.MeshLambertMaterial({ map: tex }), o = new THREE.Mesh(g, m), p = b.P(x, z); o.position.set(p.x, p.y + 1.95, p.z); b.L.root.add(o); b.L.own(g); b.L.own(m); b.L.own(tex); b.deco(new Shape().box(w + 0.24, h + 0.24, 0.08, C.woodL, 0, -0.12, -0.06, { t: 'wood', b: 0.02 }).build(), x, z, { y: 1.95 - h / 2 });
  for (const k of [-0.42, -0.14, 0.14, 0.42]) b.keep(x + k * w * 0.82, z, 0.7);
  const man = (X: number, Y: number, pose: 0 | 1 | 2 | 3) => { c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = c.fillStyle = '#23232d'; c.beginPath(); if (pose === 2) { c.ellipse(X, Y + 62, 44, 7, 0, 0, 7); c.fill(); c.beginPath(); c.arc(X + 54, Y + 56, 11, 0, 7); c.stroke(); return; } const d = pose === 1 ? -26 : 0; c.arc(X, Y - 28 + d, 14, 0, 7); c.fill(); c.beginPath(); c.moveTo(X, Y - 14 + d); c.lineTo(X, Y + 24 + d); c.moveTo(X - 22, Y - (pose === 1 ? 22 : -8) + d); c.lineTo(X, Y - 2 + d); c.lineTo(X + 22, Y - (pose === 1 ? 22 : -2) + d); c.moveTo(X - 18, Y + 60 + d * 0.6); c.lineTo(X, Y + 24 + d); c.lineTo(X + 20, Y + (pose === 1 ? 46 : 60) + d * 0.6); c.stroke(); };
  const draw = () => {
    const P = G.player.pos, guess = G.game.deathsHere ? G.regia.killedBy : b.L.traps.filter((t) => t.evil && !t.dead && t.odds > 0 && t.name !== 'Arredo curioso').sort((q, r) => Math.hypot(q.x - P.x, q.z - P.z) - Math.hypot(r.x - P.x, r.z - P.z))[0]?.name ?? 'La gravità'; c.fillStyle = '#fdf8ea'; c.fillRect(0, 0, 768, 276); c.fillStyle = '#23232d'; c.font = '27px "Lilita One", sans-serif'; c.textAlign = 'left'; c.fillText(T('ISTRUZIONI PER IL CLIENTE'), 18, 34, 520); c.textAlign = 'right'; c.fillStyle = '#c3171d'; c.fillText(T(G.game.deathsHere ? 'edizione corretta' : 'prima edizione'), 750, 34, 220);
    for (let i = 0; i < 4; i++) { const X = 14 + i * 187; c.strokeStyle = '#23232d'; c.lineWidth = 3; c.strokeRect(X, 48, 178, 214); c.fillStyle = '#23232d'; c.textAlign = 'left'; c.font = '30px "Lilita One", sans-serif'; c.fillText(String(i + 1), X + 10, 80); const cx = X + 89, cy = 140; if (i === 0) man(cx, cy, 0); if (i === 1) man(cx, cy, 1); if (i === 2) { man(cx, cy, 2); c.fillStyle = '#e5383b'; c.fillRect(cx - 50, 92, 100, 66); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx - 18, 122, 9, 0, 7); c.arc(cx + 18, 122, 9, 0, 7); c.fill(); c.fillStyle = '#23232d'; c.beginPath(); c.arc(cx - 16, 124, 4, 0, 7); c.arc(cx + 16, 124, 4, 0, 7); c.fill(); c.textAlign = 'center'; c.font = '17px "Lilita One", sans-serif'; c.fillText(T(guess), cx, 244, 166); } if (i === 3) { c.textAlign = 'center'; c.font = '64px "Lilita One", sans-serif'; c.fillStyle = '#c3171d'; c.fillText('×' + (G.save.d.deaths + 1), cx, 160, 160); c.fillStyle = '#23232d'; c.font = '17px "Lilita One", sans-serif'; c.fillText(T('Ripetere'), cx, 244, 166); } } tex.needsUpdate = true;
  };
  b.L.resets.push(() => { b.L.dirty.push(draw); }); b.L.dirty.push(draw);
}

// ───────────────────────── 5. LA PORTA ERA APERTA ─────────────────────────
/** Un cancello chiuso, un tabellone, una coda infinita. Basta spingere. */
export function openDoor(b: Kit, x: number, z: number, w: number, along: 'x' | 'z', bx: number, bz: number, ry = 0) {
  const gate = b.gate(x, z, w, along), p = b.P(x, z), P = G.player; const mk = (n: number) => textPanel([T('SERVIAMO IL NUMERO {n}', { n }), T('LEI HA IL 84')], 3.4, 1.1, { bg: '#1b2233', fg: '#ffcc3d', glow: true }); let n = 3, pan = mk(n), t = 0, told = false, wait = -2.2; const q = b.P(bx, bz); const place = () => { pan.mesh.position.set(q.x, q.y + 2.5, q.z); pan.mesh.rotation.y = ry; b.L.root.add(pan.mesh); }; place(); b.L.own({ dispose: () => pan.dispose() }); gate.set(true, true); b.L.resets.push(() => { if (!G.save.has(b.L.id + '.porta')) gate.set(true, true); else gate.set(false, true); });
  b.L.tickers.push((dt) => {
    if (!gate.up || b.L.hold) return; t += dt; const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); if (d < 13 && Math.abs(P.pos.y - p.y) < 1.5 && !told) { told = true; G.regia.say('Prego, attenda il suo turno. Mancano ottantuno persone.', 3.4); } if (told && t > 3.4) { t = 0; n += Math.random() < 0.6 ? 1 : -1; n = Math.max(1, n); pan.mesh.removeFromParent(); pan.dispose(); pan = mk(n); place(); G.audio.sfx('bell', 0.35); }
    if (alive() && d < 1.5 + (w * b.k) / 2 && told && (wait += dt) > 0 && (along === 'x' ? Math.abs(P.pos.z - p.z) : Math.abs(P.pos.x - p.x)) < 0.75) { gate.set(false); G.save.set(b.L.id + '.porta'); G.game.run(function* () { yield 0.25; G.regia.say('Era aperta.', 1.9); yield 1.6; G.audio.sfx('laugh', 0.7); }, true); }
  });
}

// ───────────────────────── 6. IL PAVIMENTO È LAVA ─────────────────────────
/** Il gioco dell'infanzia, arbitrato da qualcuno che la odia. L'ultima regola cambia tutto. */
export function lava(b: Kit, r: Rect, gate: { set(up: boolean, snap?: boolean): void }, pads: [number, number][], key: string) {
  const R = b.R(r), y = b.oy, L = b.L; b.water(r[0], r[1], r[2], r[3], { y: 0, a: 0xff4a1c, b: 0xff8a2a, hi: 0xffe28a }); L.zones.pop(); const sea = L.root.children[L.root.children.length - 1] as THREE.Mesh; sea.position.y = y - 0.6; sea.visible = false;
  const P = G.player, cu = pads.map(([x, z], i) => { const p = b.P(x, z), m = mesh(F.pouf(0.95, [C.teal, C.purple, C.yellow, C.sky, C.pink][i % 5])); m.scale.y = 0.72; m.position.set(p.x, y, p.z); L.root.add(m); L.addSolid({ x0: p.x - 0.85, x1: p.x + 0.85, z0: p.z - 0.85, z1: p.z + 0.85, y0: y, y1: y + 0.46, on: true, tag: 'prop' }); const hot = mesh(F.pouf(0.99, 0xff4a12), false); hot.scale.y = 0.73; hot.position.set(p.x, y, p.z); hot.visible = false; L.root.add(hot); return { ...p, m, hot }; });
  const toys = [F.stool(C.red), F.chair(C.woodL, C.teal), F.nightstand(C.white, C.yellow), F.officeChair(C.blue), F.bear(0.9, C.pink), F.stool(C.teal)].map((g) => { const m = mesh(g); m.visible = false; L.root.add(m); return { m, on: false, vx: 0, vz: 0 }; }); let step = -1, guide: [number, number] | null = null, hunted = 0; const on = () => cu.find((q) => Math.abs(P.pos.x - q.x) < 1.05 && Math.abs(P.pos.z - q.z) < 1.05 && P.pos.y > y + 0.3);
  const near = () => cu.reduce((a, q) => (Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < Math.hypot(a.x - P.pos.x, a.z - P.pos.z) ? q : a)), clearAll = () => { sea.visible = false; sea.position.y = y - 0.6; for (const q of cu) q.hot.visible = false; for (const t of toys) { t.on = false; t.m.visible = false; } P.fire = false; };
  const count = function* (t: string, sec: number) { G.regia.say(t, sec + 0.4); for (let i = Math.round(sec); i > 0; i--) { G.audio.sfx('blip'); yield sec / Math.round(sec); } G.audio.sfx('flame'); };
  L.resets.push(() => { step = -1; guide = null; L.nag = 1; clearAll(); gate.set(!G.save.has(key), true); }); L.leave.push(() => { P.fire = false; });
  L.guides.push(() => (step >= 0 ? guide : null));
  L.on(b.R([r[0] + (r[2] - r[0]) * 0.3, r[1], r[2], r[3]]), () => {
    if (step >= 0 || G.save.has(key)) return; step = 0; G.game.run(function* () {
      L.nag = 0; G.regia.say('Prima di andare: giochiamo!', 2); yield 1.8;
      let q = near(); guide = [q.x, q.z]; const u = (): undefined => { q = near(); guide = [q.x, q.z]; }; u(); yield* count('Il pavimento è LAVA!', 3); sea.visible = true; for (let i = 0; i < 150; i++) { sea.position.y = y + Math.min(0.07, -0.4 + i * 0.05); if (i > 8 && alive() && P.pos.y < y + 0.3) P.kill('burn', 'Il pavimento è LAVA', 0, 0); if (Math.random() < 0.4) G.fx.flame(rand(R[0], R[2]), y + 0.1, rand(R[1], R[3]), 1); yield 0; } sea.visible = false; sea.position.y = y - 0.6;
      step = 1; { const a = Math.atan2(P.pos.z - (R[1] + R[3]) / 2, P.pos.x - (R[0] + R[2]) / 2); void a; let best: [number, number] = [(R[0] + R[2]) / 2, (R[1] + R[3]) / 2], bd = 0; for (let i = 0; i < 40; i++) { const x = rand(R[0] + 1.2, R[2] - 1.2), z = rand(R[1] + 1.2, R[3] - 1.2), d = Math.min(...cu.map((c) => Math.hypot(c.x - x, c.z - z))) - Math.hypot(P.pos.x - x, P.pos.z - z) * 0.2; if (d > bd) { bd = d; best = [x, z]; } } guide = best; } yield* count('I CUSCINI sono lava!', 2.4); for (const c of cu) c.hot.visible = true; for (let i = 0; i < 110; i++) { const c = on(); if (c && alive()) P.kill('burn', 'I cuscini sono LAVA', 0, 0); if (i % 3 === 0) { const h = cu[(Math.random() * cu.length) | 0]; G.fx.flame(h.x + rand(-0.6, 0.6), y + 0.55, h.z + rand(-0.6, 0.6), 2); } yield 0; } for (const c of cu) c.hot.visible = false;
      step = 2; yield* count('Il SOFFITTO è lava!', 3); yield 1.1; G.regia.say('Niente. Era per vedere se guardava.', 2.2); yield 2.1;
      step = 3; G.regia.say('Adesso… LEI è lava!', 5); G.audio.sfx('flame'); G.audio.sfx('warhorn'); P.fire = true; hunted = 0; toys.forEach((t, i) => { const a = (i * Math.PI) / 3, x = (R[0] + R[2]) / 2 + Math.cos(a) * (R[2] - R[0]) * 0.36, z = (R[1] + R[3]) / 2 + Math.sin(a) * (R[3] - R[1]) * 0.36; t.on = true; t.m.visible = true; t.m.position.set(x, y, z); G.fx.dust(x, y + 0.3, z, 5); });
      for (let i = 0; i < 480 && hunted < toys.length; i++) { let tg: [number, number] | null = null, td = 99; toys.forEach((t, k) => { if (!t.on) return; const p = t.m.position, dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz) || 1; if (d < td) { td = d; tg = [p.x, p.z]; } const f = d < 4.5 ? 4.6 : 1, nx = clamp(p.x + ((dx / d) * f + Math.sin(i * 0.05 + k) * 1.5) * DTS, R[0] + 0.5, R[2] - 0.5), nz = clamp(p.z + ((dz / d) * f + Math.cos(i * 0.06 + k * 2) * 1.5) * DTS, R[1] + 0.5, R[3] - 0.5); t.m.rotation.y = Math.atan2(nx - p.x, nz - p.z); p.x = nx; p.z = nz; p.y = y + Math.abs(Math.sin(i * 0.3 + k)) * 0.22; if (d < 0.95) { t.on = false; t.m.visible = false; hunted++; G.fx.flame(p.x, y + 0.5, p.z, 12); G.fx.burstStars(p.x, y + 0.8, p.z, 7); G.audio.sfx('burn'); G.haptics.play('smash'); } }); guide = tg; yield 0; }
      P.fire = false; for (const t of toys) if (t.on) { G.fx.dust(t.m.position.x, y + 0.4, t.m.position.z, 6); t.on = false; t.m.visible = false; } guide = null; L.nag = 1; G.save.set(key); gate.set(false); G.audio.sfx('victory'); G.regia.say(hunted > 3 ? T('Ne ha bruciati {n}. Le è piaciuto, vero?', { n: hunted }) : 'Basta. Ha vinto lei. Non lo dica in giro.', 3.2); step = -1;
    });
  }, { once: false });
}

// ───────────────────────── 7. LO SPECCHIO SINCERO ─────────────────────────
/** I buchi si vedono solo nella stanza riflessa. Il pavimento vero giura di essere intero. */
export function mirror(b: Kit, r: Rect, cols: number[], rows: number[], w: number, d: number, col: number, exit: number) {
  const zM = r[1], mz = (z: number) => 2 * zM - z, L = b.L, pits: Pit[][] = cols.map((x) => rows.map((z) => b.pit(x, z, { w, d, delay: 0.12, color: col, plain: true, t: 'marble' }))); for (const c of pits) b.cast(rows.length - 1, rows.length - 1, ...c);
  const holes = cols.map((x) => rows.map((z) => { const m = mesh(L.own(new Shape().box(w * b.k, 0.02, d * b.k, 0x07060d, 0, 0, 0, { b: 0.004, sh: 0, g: 0.9 }).box(w * b.k + 0.14, 0.012, d * b.k + 0.14, 0xff7a5a, 0, 0, 0, { b: 0.004, sh: 0, g: 0.5 }).build()), false), p = b.P(x, mz(z)); m.position.set(p.x, p.y + 0.012, p.z); L.root.add(m); return m; })); L.mut.push(() => { holes.forEach((c, i) => c.forEach((m, j) => (m.visible = pits[i][j].evil))); });
  const p0 = b.P(r[0], zM), p1 = b.P(r[2], zM), W = p1.x - p0.x, gl = new THREE.Mesh(new THREE.PlaneGeometry(W, 3.4), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.13, depthWrite: false })); gl.position.set((p0.x + p1.x) / 2, p0.y + 1.7, p0.z - 0.02); L.root.add(gl); L.own(gl.geometry); L.own(gl.material as THREE.Material); const fr = new Shape(); for (let i = 0; i <= 4; i++) fr.box(0.16, 3.5, 0.16, C.gold, -W / 2 + (i * W) / 4, 0, 0, { b: 0.03 }); fr.box(W + 0.2, 0.18, 0.22, C.gold, 0, 3.4, 0, { b: 0.04 }).box(W, 0.14, 0.2, C.gold, 0, 0, 0, { b: 0.03 }); b.deco(fr.build(), (r[0] + r[2]) / 2, zM); L.addSolid({ x0: p0.x - 0.3, x1: p1.x + 0.3, z0: p0.z - 0.2, z1: p0.z + 0.1, y0: p0.y - 0.5, y1: p0.y + 5, on: true, tag: 'wall' });
  const twin = new Hero(); L.root.add(twin.root); let quit = 0, hat = '?'; const R = b.R(r), ex = b.P(exit, 0).x; L.resets.push(() => { quit = 0; });
  L.tickers.push((dt) => {
    const P = G.player, near = P.pos.x > R[0] - 7 && P.pos.x < R[2] + 3 && P.pos.z > R[1] - 1 && P.pos.z < R[3] + 3 && Math.abs(P.pos.y - p0.y) < 4; twin.root.visible = near && P.state !== 'dead'; if (!near) return; if (hat !== G.save.d.hat) { hat = G.save.d.hat; twin.setHat(hat); }
    if (!quit && P.pos.x > ex && alive()) { quit = 0.001; G.hud.say('Il suo riflesso si è licenziato.', 2.8); G.audio.sfx('ghost'); }
    if (quit) { quit += dt; const z = 2 * p0.z - P.pos.z; if (quit < 1.5) { twin.root.rotation.y = 0; twin.animate(dt, 'celebrate', 0); } else { twin.root.rotation.y = Math.PI; twin.root.position.z -= dt * 3; twin.animate(dt, 'run', 0.7); } void z; return; }
    twin.root.position.set(P.pos.x, P.pos.y, 2 * p0.z - P.pos.z); twin.root.rotation.y = Math.PI - P.face; twin.animate(dt, P.onGround ? 'run' : 'air', clamp(Math.hypot(P.vel.x, P.vel.z) / 5.9, 0, 1.2));
  });
  // per il bot: la strada giusta si legge nello specchio
  L.guides.push(() => { const P = G.player, h = (w * b.k) / 2; if (!inRect(P.pos.x, P.pos.z, R)) return null; for (let i = 0; i < cols.length; i++) { const cx = b.P(cols[i], 0).x; if (P.pos.x > cx + h + 0.25) continue; const j = pits[i].findIndex((q) => !q.evil), z = b.P(0, rows[j]).z; if (Math.abs(P.pos.z - z) > 0.3 && P.pos.x < cx - h) return [Math.min(P.pos.x, cx - h - 0.42), z]; return [cx + h + 0.45, z]; } return null; });
}

// ───────────────────────── 8. BILANCIA PARLANTE ─────────────────────────
/** Cassa automatica: obbedire non serve. Il passaggio è largo sei metri, di lato. */
export function checkout(b: Kit, x: number, z: number, gx: number, gz: number, gw: number) {
  const p = b.P(x, z), g = b.gate(gx, gz, gw), pad = mesh(b.L.own(new Shape().box(1.9, 0.09, 1.5, C.metal, 0, 0, 0, { t: 'metal', b: 0.03 }).box(1.6, 0.02, 1.2, 0x2c4a5a, 0, 0.09, 0, { b: 0.01, g: 0.3 }).build())); pad.position.set(p.x, p.y, p.z); b.L.root.add(pad); g.set(true, true); b.L.resets.push(() => g.set(true, true));
  const S = ['Appoggi l’articolo sulla bilancia.', 'Articolo non previsto: lei. Rimuova l’articolo.', 'Ha rimosso l’articolo. Riappoggi l’articolo.', 'Articolo più pesante di prima. Ha mangiato qualcosa?', 'Attenda l’assistenza. L’assistenza è in ferie.', 'Comunque di lato si passa. Sono sei metri.']; let i = 0, was = false, cool = 0; b.on([x - 3, z - 2.2, x + 3, z + 2.6], () => { if (!i) { i = 1; G.regia.say(S[0], 2.8); } }, { reset: false });
  b.L.tickers.push((dt) => { cool -= dt; if (!i || cool > 0 || !alive()) return; const P = G.player.pos, on = Math.abs(P.x - p.x) < 0.95 && Math.abs(P.z - p.z) < 0.8 && Math.abs(P.y - p.y) < 0.5; pad.position.y = p.y - (on ? 0.05 : 0); if (on === was || i >= S.length) return; was = on; cool = 1.1; G.audio.sfx(on ? 'alarm' : 'blip', 0.5); G.regia.say(S[i++], 3); });
}

// ───────────────────────── 9. RICOMINCIAMO DA CAPO ─────────────────────────
/** L'ultimo reparto finge di essere il primo: progressi azzerati, stesso tappeto, stessi suggerimenti. È una scenografia. */
export function replay(b: Kit, r: Rect, onEnd: () => void) {
  const L = b.L, R = b.R(r), y = b.oy, key = '8.finta', wl = 0x86c5bf, cx = (R[0] + R[2]) / 2, cz = (R[1] + R[3]) / 2, W = R[2] - R[0], D = R[3] - R[1], stage = new THREE.Group(); L.root.add(stage); const H = 4.6, P = G.player; if (G.save.has(key)) { onEnd(); return { active: false }; }
  const wall = (w: number, d: number, x: number, z: number, h = H) => { const g = new THREE.Group(), hor = w > d, s = new Shape(); s.box(w, h, d, wl, 0, 0, 0, { t: 'stripes', b: 0.02 }).box(w + (hor ? 0 : 0.08), 0.98, d + (hor ? 0.08 : 0), 0x5f8a80, 0, 0, 0, { t: 'wood', b: 0.02 }).box(w + 0.06, 0.1, d + 0.1, C.white, 0, h - 0.05, 0).box(w + (hor ? 0 : 0.14), 0.09, d + (hor ? 0.14 : 0), C.white, 0, 0.96, 0); for (let i = -1; i < 2; i += 2) s.box(hor ? 0.1 : 0.7, h * 0.8, hor ? 0.7 : 0.1, C.woodL, hor ? (i * w) / 3 : (x < cx ? -0.4 : 0.4), 0, hor ? (z < cz ? -0.4 : 0.4) : (i * d) / 3, { t: 'wood' }); g.add(mesh(L.own(s.build()))); g.position.set(x, y, z); stage.add(g); return g; };
  const gapL = cx + 1.6, gapR = cx + 4.7, N1 = wall(gapL - R[0], 0.22, (R[0] + gapL) / 2, R[1]), N2 = wall(R[2] - gapR, 0.22, (gapR + R[2]) / 2, R[1]), w0 = wall(0.22, D, R[0], cz), e0 = wall(0.22, D, R[2], cz), s0 = wall(W, 0.22, cx, R[3], 0.6);
  const paint = textPanel('', gapR - gapL, H * 0.86, { draw: (c, w, h) => { c.fillStyle = '#6fa8a0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#c98f54' : '#e6bd85'; const q = i / 7; c.fillRect(w * 0.06 + q * w * 0.12, h * (1 - (i + 1) * 0.1), w * (0.88 - q * 0.24), h * 0.1); c.fillStyle = '#8a5a34'; c.fillRect(w * 0.06 + q * w * 0.12, h * (1 - (i + 1) * 0.1) + h * 0.075, w * (0.88 - q * 0.24), h * 0.025); } } }); paint.mesh.position.set((gapL + gapR) / 2, y + H * 0.43, R[1]); stage.add(paint.mesh); L.own(paint);
  const fl = new Shape(), rr = (i: number) => ((i * 7919) % 13) / 13; let q = 0; for (let x = R[0]; x < R[2] - 0.1; x += 1) for (let z = R[1]; z < R[3] - 0.1; z += 1) { const h = (Math.floor(x) + Math.floor(z)) & 1; for (let k = 0; k < 4; k++) { const c = [C.woodL, 0xd9a868, 0xcf9a5c][(rr(q++) * 3) | 0], x1 = Math.min(R[2], x + (h ? 1 : (k + 1) * 0.25)), z1 = Math.min(R[3], z + (h ? (k + 1) * 0.25 : 1)); fl.quad(h ? x : x + k * 0.25, h ? z + k * 0.25 : z, x1, z1, y + 0.02, c, { t: 'wood' }); } } for (let i = 0; i < 12; i++) for (let j = 0; j < 11; j++) fl.quad(cx - 2.9 + i * 0.5, cz - 2.2 + j * 0.5, cx - 2.4 + i * 0.5, cz - 1.7 + j * 0.5, y + 0.035, (i & 1) + (j & 1) === 2 ? C.red : (i & 1) + (j & 1) === 1 ? 0xf2a6a4 : C.white, { t: 'fabric' }); stage.add(mesh(L.own(fl.build()), false));
  const put = (g: THREE.BufferGeometry, x: number, z: number, a = 0) => { const m = mesh(g); m.position.set(cx + x, y, cz + z); m.rotation.y = a; stage.add(m); }; put(F.sofa(C.blue, 2.4), -3.2, -3.9); put(F.tv(), 5.7, -3.8); put(F.armchair(C.yellow), -5.6, -2.3, 1.1); put(F.plant(1), 5.7, 4); put(F.plant(0), -5.7, 4); put(F.basket(), 2.4, 2.9); put(F.signPost(), 0.6, -4);
  const box = [[R[0] - 0.4, R[1] - 0.4, R[2] + 0.4, R[1] + 0.12], [R[0] - 0.4, R[3] - 0.12, R[2] + 0.4, R[3] + 0.4], [R[0] - 0.4, R[1], R[0] + 0.12, R[3]], [R[2] - 0.12, R[1], R[2] + 0.4, R[3]]].map(([x0, z0, x1, z1]) => { const s = { x0, z0, x1, z1, y0: y - 0.5, y1: y + 5, on: true, ref: stage }; L.dyn.push(s); return s; }); const st = { active: true }; let t = 0; L.hold = true;
  const theme = L.theme, one = { ...theme, bg: 0x23273a, sky: 0xfff2dc, ground: 0x9a8f8a, hemi: 1.62, sun: 0xffe6bf, sunI: 2.15, music: 'muzak' };
  L.start = () => { if (!st.active) return; L.nag = 0; G.game.theme(one); G.audio.setTheme('muzak'); G.hud.amnesia = true; G.hud.refresh(); P.hero.setHat(''); P.hero.setTool(null); G.hud.card('Piano 5 · Reparto 1', 'Showroom Soggiorno'); G.game.run(function* () { yield 1.2; G.hud.say('…pronto? C’è nessuno?', 2.6); yield 1.6; if (st.active) G.hud.hint('walk'); yield 2.4; if (st.active) G.hud.hint(null); }); };
  const reveal = () => {
    if (!st.active) return; st.active = false; G.hud.hint(null); G.save.set(key); G.audio.music(null); G.audio.sfx('bonk'); G.audio.sfx('tapestop'); P.stun(0.7, 0, 1.6); G.cam.shake(0.3);
    G.game.run(function* () { yield 0.8; const list = [N2, N1, w0, e0, s0]; for (const g of list) { G.audio.sfx(g === N2 ? 'neon' : 'creak'); if (g === N2) G.game.theme(theme); for (let i = 0; i <= 22; i++) { const k = i / 22; g.position.y = y + k * k * 8; if (g === N2) paint.mesh.position.y = y + H * 0.43 + k * k * 8; yield 0; } g.visible = false; if (g === N2) paint.mesh.visible = false; G.cam.shake(0.15); }
      L.hold = false; for (const s of box) s.on = false; L.nag = 1; G.hud.amnesia = false; G.hud.refresh(); G.hud.deaths(G.save.d.deaths, true); P.refreshLook(); P.hero.setHat(G.save.d.hat); G.audio.setTheme(theme.music); G.audio.sfx('laugh'); G.regia.say('Progressi azzerati. La sua faccia! Impagabile.', 3.4); onEnd(); }, true);
  };
  L.tickers.push((dt) => { if (!st.active || G.game.state !== 'play') return; t += dt; if (alive() && ((P.pos.z < R[1] + 0.75 && P.pos.x > gapL - 0.2 && P.pos.x < gapR + 0.2) || t > 26)) reveal(); }); L.guides.push(() => (st.active ? [(gapL + gapR) / 2, R[1] + 0.4] : null)); L.leave.push(() => { G.hud.amnesia = false; }); return st;
}

// ───────────────────────── 10. ZERBINO TRADITORE ─────────────────────────
/** Lo stesso zerbino, le stesse urla. Chi ha imparato la lezione, la impara di nuovo. */
export function matTrap(b: Kit, x: number, z: number, trig: Rect, col: number, tex: 'marble' | 'wood' | 'carpet' | 'concrete') {
  const pit = b.pit(x, z, { w: 1.7, d: 1.4, delay: 0.05, color: col, plain: true, t: tex }), p = b.P(x, z), sh = new THREE.Mesh(new THREE.PlaneGeometry(7, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false })), rug = mesh(b.L.own(new Shape().box(1.7, 0.035, 1.1, 0x8a5a34, 0, 0, 0, { t: 'carpet', b: 0.01 }).box(1.5, 0.01, 0.9, 0xb98a4a, 0, 0.034, 0, { t: 'carpet', b: 0.004 }).build()), false), tx = b.text('RESTI QUI', x, 0.05, z, 1.4, 0.5, { rx: -Math.PI / 2, bg: 'none', fg: '#4a2c18' });
  sh.position.set(p.x, p.y + 0.03, p.z); rug.position.set(p.x, p.y, p.z); b.L.root.add(sh, rug); b.L.own(sh.geometry); b.L.own(sh.material as THREE.Material); let t = -1; const home = (k: number) => { rug.position.y = p.y - k; tx.position.y = p.y + 0.05 - k; }; b.L.resets.push(() => { t = -1; home(0); (sh.material as THREE.MeshBasicMaterial).opacity = 0; });
  b.on(trig, () => { if (t < 0 && G.game.deathsHere < 6) { t = 0; G.regia.say('SCAPPI!', 1.6); G.audio.sfx('creak'); G.cam.shake(0.2); } });
  b.L.tickers.push((dt) => { if (t >= 0 && t < 3) { t += dt; (sh.material as THREE.MeshBasicMaterial).opacity = t < 1.6 ? smooth(t / 1.6) * 0.42 : Math.max(0, 0.42 - (t - 1.6)); if (t > 1.6 && t - dt <= 1.6) { G.audio.sfx('squeak'); G.hud.say('Era solo una nuvola di polvere.', 1.8); } } if (pit.st >= 2) { home(Math.min(9, pit.tm * 12)); if (pit.st === 2 && pit.tm < dt * 1.5) G.regia.say('Quella lezione valeva solo al quinto piano.', 3); } });
}

// ───────────────────────── 11. LE OMBRE MENTONO ─────────────────────────
/** Ombra enorme, vaso minuscolo. Ombra minuscola… */
export function shadows(b: Kit, r: Rect) {
  const L = b.L, R = b.R(r), y = b.oy, sm = L.own(new THREE.MeshBasicMaterial({ color: 0x0a0a14, transparent: true, opacity: 0, depthWrite: false })), disc = L.own(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2)), sh = new THREE.Mesh(disc, sm); sh.visible = false; L.root.add(sh);
  const pot = mesh(L.own(new Shape().cyl(0.36, 0.25, 0.42, 0xc8683c, 0, 0, 0, { seg: 14, t: 'plastic' }).cyl(0.42, 0.42, 0.1, 0xb5582f, 0, 0.4, 0, { seg: 14 }).ball(0.34, C.green, 0, 0.72, 0, { seg: 10, t: 'leaf' }).ball(0.22, 0x4f9a4a, 0.2, 0.86, 0.06, { seg: 8, t: 'leaf' }).ball(0.2, 0x4f9a4a, -0.18, 0.84, 0.1, { seg: 8, t: 'leaf' }).build())); pot.visible = false; L.root.add(pot);
  let st = 0, t = 0, n = 0, x = 0, z = 0; const P = G.player, off = () => { sh.visible = pot.visible = false; }; L.resets.push(() => { st = 0; t = 0; off(); });
  L.tickers.push((dt) => {
    t += dt; const inR = inRect(P.pos.x, P.pos.z, R) && Math.abs(P.pos.y - y) < 1.4;
    if (st === 0) { if (inR && alive() && n < 4) { st = 1; t = 0; x = P.pos.x; z = P.pos.z; sh.visible = true; G.audio.sfx('creak', 0.7); } }
    else if (st === 1) { const k = clamp(t / 2.3, 0, 1); x += (P.pos.x - x) * (1 - Math.exp(-5 * dt)); z += (P.pos.z - z) * (1 - Math.exp(-5 * dt)); sh.position.set(x, y + 0.03, z); sh.scale.setScalar(0.4 + k * 1.5); sm.opacity = 0.12 + k * 0.42; if (!alive()) { st = 9; off(); return; } if (k >= 1) { t = 0; if (n === 2) { st = 9; off(); G.hud.say('Oggi i vasi sono in sciopero.', 2.4); n++; return; } st = 2; pot.visible = true; pot.scale.setScalar(0.42); G.audio.sfx('zoom', 0.6); } }
    else if (st === 2) { const k = Math.min(1, t / 0.3); pot.position.set(P.pos.x, P.pos.y + 1.3 + (1 - k * k) * 7, P.pos.z); if (k >= 1) { G.audio.sfx('bonk'); G.fx.bits(P.pos.x, P.pos.y + 1.4, P.pos.z, [0xc8683c, C.green], 10, 0.07, 3, 3); pot.visible = false; P.stun(0.3); x = P.pos.x; z = P.pos.z; st = 3; t = 0; sh.scale.setScalar(0.14); sh.position.set(x, y + 0.03, z); sm.opacity = 0.6; G.hud.say('Tutto qui?', 1.1); } }
    else if (st === 3) { if (t > 1.05) { st = 4; t = 0; pot.visible = true; pot.scale.setScalar(3.6); pot.position.set(x, y + 12, z); G.audio.sfx('zoom'); } }
    else if (st === 4) { const k = Math.min(1, t / 0.24); pot.position.y = y + (1 - k * k) * 12; if (k >= 1) { st = 5; t = 0; n++; sh.visible = false; G.cam.shake(0.8); G.audio.sfx('slam'); G.audio.sfx('glass'); for (let i = 0; i < 7; i++) G.fx.dust(x + rand(-1.4, 1.4), y + 0.2, z + rand(-1.4, 1.4), 5); const dx = P.pos.x - x, dz = P.pos.z - z; if (alive() && Math.hypot(dx, dz) < 1.4 && P.pos.y < y + 2) P.kill('squash', 'Vaso GIGANTÅ', dx, dz); else if (alive()) G.regia.say('Le ombre mentono. Ma lei corre bene, per essere un reso.', 3); } }
    else if (st === 5 && t > 0.5) { st = 9; G.fx.bits(x, y + 1.4, z, [0xc8683c, 0xb5582f, C.green, 0x6b4426], 40, 0.2, 6, 6); G.audio.sfx('break', 0.7); pot.visible = false; }
  });
}

// ───────────────────────── 12. SERRANDA INCEPPATA ─────────────────────────
/** L'uscita funziona al secondo tentativo. Come tutto, qui dentro. */
export function jammed(b: Kit, next: number) {
  return () => { const P = G.player, key = b.L.id + '.serranda'; G.audio.sfx('door'); if (G.save.has(key) || G.game.silent) { G.game.goto(next); return; } G.save.set(key); P.state = 'lock'; P.vel.set(0, 0, 0); G.hud.shutter(true); G.audio.sfx('gate'); G.game.run(function* () { yield 0.95; G.hud.shutter(false); G.audio.sfx('tapestop'); G.cam.shake(0.3); yield 0.7; G.regia.say('È ancora qui? Che imbarazzo. Un attimo, si è inceppata.', 2.6); yield 2.1; for (let i = 0; i < 3; i++) { G.audio.sfx('bonk'); G.cam.shake(0.35); yield 0.32; } G.game.goto(next); }, true); };
}
