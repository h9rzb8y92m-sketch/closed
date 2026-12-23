// I numeri della 3.1: scherzi che giocano con lo schermo, con i pulsanti e con l'identità del giocatore. Stesse regole di Gags.ts.
import * as THREE from 'three';
import { C, F, G, type Kit } from './Kit';
import { Shape, mesh } from '../graphics/Shape';
import { Hero } from '../graphics/Hero';
import { clamp, pick, rand, TAU, type Rect } from '../core/util';
import { textPanel } from './LevelBuilder';
import type { Gate } from '../entities/Interactables';
import type { Pit } from '../entities/Traps';

const alive = () => G.player.state === 'alive';

// ───────────────────────── 13. QUESTO LATO SU ─────────────────────────
/** Il collo viene capovolto. Il collo è lo schermo. Chi gira il telefono scopre che si gira anche il resto. */
export function thisSideUp(b: Kit, r: Rect, sec = 8.5) {
  const off = () => document.body.classList.remove('is-flip'); let on = 0, turned = false; const type = () => screen.orientation?.type ?? '', t0 = { v: '' };
  b.L.resets.push(() => { on = 0; off(); }); b.L.leave.push(off);
  b.on(r, () => { if (!alive() || G.game.silent) return; on = sec; turned = false; t0.v = type(); G.audio.sfx('zoom'); G.audio.sfx('thud'); G.cam.shake(0.5); document.body.classList.add('is-flip'); G.regia.say('Collo capovolto. QUESTO LATO SU.', 2.8); }, { reset: false });
  b.L.tickers.push((dt) => { if (on <= 0) return; if (!turned && type() !== t0.v) { turned = true; G.regia.say('Ha girato il telefono. Bravo. L’abbiamo rigirato anche noi.', 3); } if ((on -= dt) <= 0) { off(); G.audio.sfx('zoom'); G.regia.say(turned ? 'Adesso può rimetterlo com’era.' : 'Ah no, era giusto prima.', 2.6); } });
}

// ───────────────────────── 14. IL PULSANTE CONGELATO ─────────────────────────
/** Il pulsante Salta si stacca dallo schermo, cade nella stanza e scivola via sul ghiaccio. Senza, non si salta. */
export function frozenButton(b: Kit, r: Rect, trig: Rect, key: string) {
  const L = b.L, R = b.R(r), y = b.oy, P = G.player, s = new Shape(); s.cyl(0.66, 0.7, 0.16, C.woodL, 0, 0, 0, { seg: 26, t: 'wood' }).cyl(0.55, 0.55, 0.05, 0x58b06a, 0, 0.16, 0, { seg: 24, t: 'fabric' }).push(0, 0.215, 0.06, Math.PI).extrude([[-0.08, -0.26], [0.08, -0.26], [0.08, 0.06], [0.24, 0.06], [0, 0.32], [-0.24, 0.06], [-0.08, 0.06]], 0.02, C.black, 0, 0.02, 0, { rx: Math.PI / 2 }).pop();
  const m = mesh(L.own(s.build())); m.visible = false; L.root.add(m); let st = 0, t = 0, vx = 0, vz = 0, vy = 0, kicks = 0, cool = 0; const btn = () => document.querySelector('#btns .jump');
  const back = (line?: string) => { P.noJump = false; btn()?.classList.remove('gone'); m.visible = false; if (st > 0 && st < 9) { st = 9; G.save.set(key); if (line) G.regia.say(line, 3); } }; L.resets.push(() => { if (st > 0 && st < 9) back('Morendo ha recuperato il pulsante. Metodo discutibile.'); }); L.leave.push(() => { st = 9; back(); });
  b.on(trig, () => { if (st || !alive() || G.save.has(key) || G.game.silent) return; st = 1; t = 0; G.audio.sfx('glass', 0.7); btn()?.classList.add('gone'); P.noJump = true; G.regia.say('Il pulsante Salta si è congelato. E si è staccato.', 3); }, { reset: false });
  L.tickers.push((dt) => {
    if (st < 1 || st > 2) return; t += dt; cool -= dt; const p = m.position;
    if (st === 1) { if (t < 0.7) return; if (!m.visible) { m.visible = true; const a = rand(TAU); p.set(clamp(P.pos.x + Math.sin(a) * 2.6, R[0] + 1, R[2] - 1), y + 9, clamp(P.pos.z + Math.cos(a) * 2.2, R[1] + 1, R[3] - 1)); vy = 0; } vy -= 22 * dt; p.y += vy * dt; m.rotation.x += dt * 6; if (p.y <= y) { p.y = y; m.rotation.x = 0; st = 2; t = 0; const a = rand(TAU); vx = Math.sin(a) * 4; vz = Math.cos(a) * 4; G.audio.sfx('clack'); G.fx.snow(p.x, y + 0.2, p.z, 12); G.hud.say('Il pulsante! È scivolato là!', 2.2); } return; }
    vx *= 1 - 0.32 * dt; vz *= 1 - 0.32 * dt; let nx = p.x + vx * dt, nz = p.z + vz * dt; if (nx < R[0] + 0.8 || nx > R[2] - 0.8 || L.blocked(nx, p.z, y, 0.55, 0.3)) { vx = -vx * 0.85; nx = p.x; G.audio.sfx('clack', 0.4); } if (nz < R[1] + 0.8 || nz > R[3] - 0.8 || L.blocked(nx, nz, y, 0.55, 0.3)) { vz = -vz * 0.85; nz = p.z; G.audio.sfx('clack', 0.4); } p.x = nx; p.z = nz; m.rotation.y += dt * Math.hypot(vx, vz) * 0.7; if (Math.random() < dt * 5) G.fx.spark(p.x, y + 0.4, p.z, 1, 0xbfeaff);
    const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz) || 1; if (alive() && d < 1.15 && cool < 0) { if (kicks < 2) { kicks++; cool = 0.45; vx = (dx / d) * 9.5; vz = (dz / d) * 9.5; G.audio.sfx('squeak'); G.haptics.play('stun'); G.hud.say(kicks === 1 ? 'Scivola!' : 'Quasi.', 1.4); } else { G.fx.burstStars(p.x, y + 0.6, p.z, 12); G.audio.sfx('item'); back('Pulsante recuperato. Ora fa un rumore strano, ma salta.'); } } if (st === 2 && t > 30) back('Il pulsante è tornato da solo. Aveva freddo.');
  });
}

// ───────────────────────── 15. CHI È LEI? ─────────────────────────
/** Sei clienti identici obbediscono tutti ai comandi, ognuno a modo suo. Uno solo è il giocatore, e la camera non dice quale. */
export function lineup(b: Kit, r: Rect, pad: [number, number], gate: Gate, key: string) {
  const L = b.L; if (G.save.has(key)) return; const R = b.R(r), P = G.player, q = b.P(...pad), y = b.oy, cx = (R[0] + R[2]) / 2, cz = (R[1] + R[3]) / 2; const M: [number, number, number, number][] = [[-1, 0, 0, 1], [1, 0, 0, -1], [-1, 0, 0, -1], [0, 1, 1, 0], [0, -1, 1, 0]];
  const plate = mesh(L.own(new Shape().cyl(0.95, 1.05, 0.08, C.gold, 0, 0, 0, { seg: 28, t: 'metal', g: 0.2 }).cyl(0.8, 0.8, 0.02, C.teal, 0, 0.08, 0, { seg: 26, t: 'carpet' }).build()), false); plate.position.set(q.x, q.y - 0.05, q.z); L.root.add(plate); const lab = textPanel('SOLO ORIGINALI', 1.4, 0.36, { bg: 'none', fg: '#fff4dc' }); lab.mesh.rotation.x = -Math.PI / 2; lab.mesh.position.set(q.x, q.y + 0.06, q.z); L.root.add(lab.mesh); L.own(lab);
  const tw = M.map((m) => { const h = new Hero(); h.root.visible = false; L.root.add(h.root); return { m, h, x: 0, z: 0, on: false }; }); let on = false, cool = 0, wrong = 0; const cam = { r: [R[0] - 1, R[1] - 1, R[2] + 1, R[3] + 1] as Rect, y0: y - 1, y1: y + 6, kind: 'cam' as const, cam: { fix: [cx, y, cz - 0.4] as [number, number, number], w: 1, dist: 17.5, pitch: 47, look: 0, k: 4 } };
  const end = (won: boolean) => { on = false; L.hold = false; L.nag = 1; L.zones = L.zones.filter((z) => z !== cam); for (const t of tw) if (t.on) { t.on = false; t.h.root.visible = false; if (won) G.fx.bits(t.x, y + 0.9, t.z, [0xbfeaff, C.white, C.sky], 14, 0.16, 5, 5); } if (won) { G.audio.sfx('glass'); G.save.set(key); gate.set(false); G.regia.say(wrong > 2 ? 'Rimasto solo lei. Per esclusione, è lei.' : 'È lei. L’abbiamo riconosciuta dalla paura.', 3.2); } };
  const scatter = () => { const n = tw.length + 1, a0 = rand(TAU), slot = Array.from({ length: n }, (_, i) => { const a = a0 + (i * TAU) / n; return [cx - 1.2 + Math.sin(a) * (R[2] - R[0]) * 0.27, cz + Math.cos(a) * (R[3] - R[1]) * 0.3] as const; }).sort(() => Math.random() - 0.5); const [x, z] = slot[n - 1]; P.place(x, y, z, rand(TAU)); tw.forEach((t, i) => { [t.x, t.z] = slot[i]; t.on = true; t.h.root.visible = true; t.h.root.rotation.set(0, rand(TAU), 0); t.h.setHat(G.save.d.hat); t.h.setTool(P.hero.tool?.geometry ?? null); }); for (const [X, Z] of slot) G.fx.dust(X, y + 0.5, Z, 7); };
  const start = (first: boolean) => { if (G.save.has(key) || G.game.silent) return; gate.set(true, true); G.game.run(function* () { yield first ? 1.1 : 0.3; if (first) { G.hud.flash('#000', 900); G.audio.sfx('dark'); } L.zones.push(cam); G.cam.set(cam.cam); L.hold = true; L.nag = 0; scatter(); on = true; cool = 0.6; yield 0.7; G.regia.say(first ? 'Uno di voi è il cliente. Gli altri sono specchi. Il cliente salga sulla pedana.' : 'Rifacciamo. Stavolta provi a sembrare vero.', 4.4); }, true); };
  L.start = () => start(true); L.resets.push(() => { if (on) { end(false); start(false); } }); L.leave.push(() => { on = false; L.hold = false; });
  L.tickers.push((dt) => {
    if (!on) return; cool -= dt; const v = P.vel, sp = Math.hypot(v.x, v.z); for (const t of tw) { if (!t.on) continue; const [a, c, d, e] = t.m, vx = a * v.x + c * v.z, vz = d * v.x + e * v.z; t.x = clamp(t.x + vx * dt, R[0] + 0.55, R[2] - 0.55); t.z = clamp(t.z + vz * dt, R[1] + 0.55, R[3] - 0.55); const o = t.h.root; o.position.set(t.x, P.pos.y, t.z); if (sp > 0.4) o.rotation.y = Math.atan2(vx, vz); t.h.animate(dt, P.onGround ? 'run' : 'air', clamp(sp / 5.9, 0, 1.2)); if (cool < 0 && Math.hypot(t.x - q.x, t.z - q.z) < 0.85) { t.on = false; o.visible = false; wrong++; cool = 0.5; G.fx.bits(t.x, y + 0.9, t.z, [0xbfeaff, C.white, C.sky], 22, 0.18, 5, 6); G.audio.sfx('glass'); G.hud.say(pick(['Quello era uno specchio. Sette anni di sconti.', 'No. Lei è quello più confuso.', 'Specchio. Dal vivo lei è peggio.']), 2.2); } }
    if (cool < 0 && alive() && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 0.85) end(true);
  });
}

// ───────────────────────── 16. L'ASTA DEL PAVIMENTO ─────────────────────────
/** Il pavimento viene venduto un pezzo alla volta, con il cliente sopra. L'ultimo pezzo non lo vuole nessuno. */
export function auction(b: Kit, r: Rect, nx: number, nz: number, col: number, gate: Gate, key: string) {
  const L = b.L, w = (r[2] - r[0]) / nx, d = (r[3] - r[1]) / nz, y = b.oy, P = G.player, T: Pit[] = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) T.push(b.pit(r[0] + (i + 0.5) * w, r[1] + (j + 0.5) * d, { w, d, color: (i + j) & 1 ? col : 0xc4c0b6, plain: true, safe: true, t: 'concrete' })); const near = (a: number) => { const i = a % nx, j = (a / nx) | 0, o: number[] = []; if (i) o.push(a - 1); if (i < nx - 1) o.push(a + 1); if (j) o.push(a - nx); if (j < nz - 1) o.push(a + nx); return o; };
  const whole = (S: Set<number>) => { const f = [...S][0], seen = new Set([f]), Q = [f]; while (Q.length) for (const n of near(Q.pop()!)) if (S.has(n) && !seen.has(n)) { seen.add(n); Q.push(n); } return seen.size === S.size; }, under = () => T.findIndex((t) => Math.abs(P.pos.x - t.x) <= (w * b.k) / 2 && Math.abs(P.pos.z - t.z) <= (d * b.k) / 2);
  const lab = [0, 1].map(() => { const p = textPanel('VENDUTO', w * b.k * 0.9, 0.62, { bg: '#e5383b', fg: '#fff', border: '#fff', glow: true }); p.mesh.rotation.set(-Math.PI / 2, 0, 0.14, 'YXZ'); p.mesh.visible = false; L.root.add(p.mesh); L.own(p); return p.mesh; }); let on = false, last = -1, left = new Set<number>(); const off = () => { on = false; for (const l of lab) l.visible = false; };
  L.resets.push(() => { off(); gate.set(!G.save.has(key), true); }); L.leave.push(off); L.guides.push(() => (on && last >= 0 ? [T[last].x, T[last].z] : null));
  b.on([r[0] + 0.5, r[1], r[2], r[3]], () => {
    if (on || G.save.has(key)) return; on = true; left = new Set(T.keys()); const order: number[] = []; const S = new Set(left); while (S.size > 1) { const c = [...S].filter((n) => { const q = new Set(S); q.delete(n); return whole(q); }), n = pick(c); S.delete(n); order.push(n); } last = [...S][0];
    G.game.run(function* () {
      const nag = L.nag; L.nag = 0; G.audio.sfx('gong'); G.regia.say('Asta giudiziaria. Lotto unico: il pavimento.', 2.6); yield 1.7; let gap = 1.05, k = 0; const SAY: Record<number, string> = { 2: 'Venduto! Alla signora col cappello.', 5: 'Venduto! A un signore che non cammina.', 8: 'Chi offre di più? Il cliente offre resistenza.' };
      for (const n of order) { const t = T[n], l = lab[k % 2]; l.visible = true; l.position.set(t.x, y + 0.03, t.z); l.scale.setScalar(1.25); G.audio.sfx('bonk', 0.8); if (SAY[k]) G.hud.say(SAY[k], 2); for (let i = 0; i < 8; i++) { l.scale.setScalar(1.25 - i * 0.03); yield 0; } yield gap; t.drop(); l.visible = false; left.delete(n); gap = Math.max(0.62, gap - 0.045); k++; }
      yield 0.6; G.regia.say(under() === last ? 'Nessuna offerta per l’ultimo pezzo. Né per lei.' : 'Asta deserta. Come il negozio.', 3); G.audio.sfx('tapestop'); yield 1.9; for (const t of T) { t.restore(); G.audio.sfx('clack', 0.3); yield 0.07; } G.save.set(key); on = false; gate.set(false); G.audio.sfx('coin'); L.nag = nag;
    });
  });
}

// ───────────────────────── 17. DUE ORSI E UN MURO ─────────────────────────
/** Uno mente sempre, l'altro la detesta. Nessuno chiede mai niente al muro. */
export function twoBears(b: Kit, x: number, z: [number, number, number], w: number, wall: number, key: string) {
  const L = b.L, P = G.player, y = b.oy, p = z.map((q) => b.P(x, q)), W = w * b.k; let done = G.save.has(key), tried = 0, k = done ? 1 : 0, press = 0, told = false; const sol = (q: { x: number; z: number }) => { const s = { x0: q.x - 0.16, x1: q.x + 0.16, z0: q.z - W / 2, z1: q.z + W / 2, y0: y - 0.5, y1: y + 5, on: true, ref: L }; L.dyn.push(s); return s; };
  const mid = sol(p[1]), pan = mesh(L.own(new Shape().box(0.3, 1.2, W, wall, 0, 0, 0, { t: 'stripes', b: 0.02 }).box(0.4, 0.1, W + 0.02, C.white, 0, 1.17, 0, { b: 0.025 }).build())); pan.position.set(p[1].x, y, p[1].z); L.root.add(pan); if (done) { mid.on = false; pan.visible = false; }
  const D = [0, 2].map((i) => { const g = new THREE.Group(), leaf = mesh(L.own(new Shape().box(0.12, 2.1, W, i ? C.sky : C.pink, 0, 0, W / 2, { t: 'wood' }).box(0.15, 0.75, W * 0.66, i ? C.sky : C.pink, 0, 0.2, W / 2, { t: 'wood', sh: 0.3 }).box(0.15, 0.75, W * 0.66, i ? C.sky : C.pink, 0, 1.12, W / 2, { t: 'wood', sh: 0.3 }).ball(0.07, C.gold, -0.12, 1, W - 0.25, { seg: 8 }).build())); leaf.position.z = -W / 2; const fr = mesh(F.doorFrame(W, C.white)); fr.rotation.y = Math.PI / 2; const fist = mesh(L.own(new Shape().ball(0.42, C.red, 0, 0, 0, { seg: 14, t: 'leather' }).ball(0.16, C.red, 0, 0.26, 0.28, { seg: 8, t: 'leather' }).cyl(0.09, 0.09, 1.5, C.metal, 0.9, -0.75, 0, { rz: Math.PI / 2, seg: 8 }).build())); fist.position.set(1.2, 1, 0); fist.visible = false; g.add(leaf, fr, fist); g.position.set(p[i].x, y, p[i].z); L.root.add(g); sol(p[i]); return { leaf, fist, q: p[i], t: 0, used: false, i }; });
  const bears = [0, 2].map((i) => { const m = b.obj(F.bear(1.15, i ? 0x8fa3b8 : 0xb07a4a), x - 1.15 / b.k, 0, z[i] + (i ? -1 : 1) * (w / 2 + 0.2)); m.rotation.y = -Math.PI / 2 + (i ? 0.5 : -0.5); return m; });
  const open = (line: string) => { if (done) return; done = true; G.save.set(key); G.audio.sfx('creak'); G.audio.sfx('rumble', 0.6); G.cam.shake(0.25); G.regia.say(line, 3.4); };
  L.tickers.push((dt) => {
    const dz = [0, 1, 2].map((i) => Math.abs(P.pos.z - p[i].z)), dx = p[1].x - P.pos.x, by = alive() && Math.abs(P.pos.y - y) < 1.4 && dx > 0; if (done) { k = Math.min(1, k + dt * 1.3); pan.position.y = y - k * 1.35; if (k >= 1 && mid.on) { mid.on = false; pan.visible = false; } }
    if (!told && !done && by && dx < 5.5) { told = true; G.game.run(function* () { G.hud.say('Orso a sinistra: «La porta giusta è la mia.»', 2.6); bears[0].position.y = y + 0.1; yield 2.7; G.hud.say('Orso a destra: «Lui mente. Anch’io.»', 2.8); }); } bears.forEach((m, i) => { m.position.y = y + Math.max(0, Math.sin(L.time * 5 + i * 2.4)) * 0.05; });
    for (const d of D) { d.t = Math.max(0, d.t - dt); const o = d.t > 0 ? Math.min(1, (1.5 - d.t) / 0.1) * Math.min(1, d.t / 0.5) : 0; d.leaf.rotation.y = o * 1.9; d.fist.visible = o > 0.05; d.fist.position.x = 1.2 - o * 1.9; if (by && d.t <= 0 && dx < 0.72 && dz[d.i] < W / 2 && Math.abs(P.vel.x) + Math.abs(P.vel.z) > 0.8) { d.t = 1.5; if (!d.used) { d.used = true; tried++; } P.shove(-11, rand(-1.5, 1.5), 5.5, 0.7); G.audio.sfx('smack'); G.audio.sfx('boing'); G.audio.sfx('laugh', 0.6); G.cam.shake(0.35); G.hud.say(d.i ? 'Orso a destra: «Non era neanche questa.»' : 'Orso a sinistra: «Gliel’avevo detto, che mentivo.»', 2.4); if (tried > 1 && !done) G.game.run(function* () { yield 2.3; open('Era il muro. Nessuno chiede mai niente al muro.'); }, true); } }
    press = !done && by && dx < 0.6 && dz[1] < W / 2 ? press + dt : 0; if (press > 0.45) open(tried ? 'Era il muro. Nessuno chiede mai niente al muro.' : 'Ha chiesto subito al muro. Il muro si è commosso.');
  });
}
