// La Direzione: decide a ogni vita chi è cattivo, commenta, umilia, fotografa. È il vero antagonista del gioco.
import * as THREE from 'three';
import { G } from './ctx';
import { insane } from './Insane';
import { TAU, clamp, pick, rand } from './util';
import * as LN from './Lines';
import { T, euro } from './i18n';
import { $, el } from '../ui/HUD';
import { F, C } from '../graphics/MeshFactory';
import { mesh, Shape } from '../graphics/Shape';
import type { Trap } from '../entities/Traps';

/** quanto ci odiano, reparto per reparto: moltiplica la probabilità che un arredo sia cattivo */
const hate = (floor: number) => (floor < 2 ? 1.3 : floor < 3 ? 1.45 : 1.6);
export interface Photo { cv: HTMLCanvasElement; cause: string; n: number; u: string }
const ALBUM = 'closed.foto.v2';
/** Tessera fedeltà: più si muore, più si sale. Non dà diritto a nulla. */
const TIERS: [number, string][] = [[0, 'Cliente Occasionale'], [10, 'Tessera Bronzo, ammaccata'], [30, 'Tessera Argento, piegata'], [60, 'Tessera Oro, placcata'], [110, 'Tessera Platino, a pezzi'], [180, 'Complemento d’Arredo Onorario'], [300, 'Reso Perpetuo']];
export const tier = (n: number) => { const i = TIERS.filter(([k]) => n >= k).length - 1, q = TIERS[i + 1]; return { name: T(TIERS[i][1]), next: q ? T('Mancano {n} resi per: {t}', { n: q[0] - n, t: T(q[1]) }) : T('Non c’è niente dopo. Ha finito le tessere.') }; };
interface Missile { m: THREE.Mesh; on: boolean; t: number; T: number; a: THREE.Vector3; b: THREE.Vector3; h: number }

export class Regia {
  /** ultime foto ricordo delle morti */ photos: Photo[] = []; private shot = -1; private shotCause = '';
  private said: string[] = []; private lifeT = 0; private idleT = 0; private nextT = 9; private lastPos = new THREE.Vector3(); last: Trap | null = null; killedBy = '';
  private board = document.createElement('canvas'); tex: THREE.CanvasTexture; private msl: Missile[] = []; private runaway = 0; private bannerEl: HTMLElement | null = null; private bannerN = 0; private dark = 0; private lastBan = 0; private wakeT = 3;
  constructor() {
    this.board.width = 256; this.board.height = 192; this.tex = new THREE.CanvasTexture(this.board); this.tex.colorSpace = THREE.SRGBColorSpace; this.drawBoard(); this.loadAlbum();
    for (let i = 0; i < 5; i++) { const g = i % 2 ? new Shape().box(0.6, 0.2, 0.6, pick([C.red, C.teal, C.yellow]), 0, -0.1, 0, { b: 0.09, t: 'fabric' }).build() : new Shape().box(0.24, 0.13, 0.6, C.pink, 0, 0, 0, { b: 0.05, t: 'plush' }).box(0.26, 0.16, 0.3, C.red, 0, 0.06, 0.12, { b: 0.06, t: 'plush' }).build(); const m = mesh(g); m.visible = false; G.game.scene.add(m); this.msl.push({ m, on: false, t: 0, T: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), h: 2 }); }
  }

  /** Quanto è cattivo il tratto che si sta giocando (vedi Level.pace). */
  get pace() { const k = G.level.pace[G.save.d.flag] ?? 1; return insane() ? Math.max(1, k) : k; }
  private mood = 0; private moodN = 0;
  /** Conseguenze del sondaggio: per qualche vita i mobili odiano di più (o di meno). */
  grudge(k: number, lives: number) { this.mood = k; this.moodN = lives; }

  // ───────────── distribuzione delle parti ─────────────
  /** dove si è passati nella vita precedente: i mobili prendono appunti */ private trail: [number, number][] = []; private trailT = 0;
  /** Nuova vita: ogni arredo pesca se fare il bravo o no. Chi ha appena colpito spesso si finge innocente. */
  cast() {
    const L = G.level, md = this.moodN > 0 ? this.mood : 0; for (const t of L.traps) { if (t.odds < 1) { let o = Math.min(0.92, t.odds * (hate(L.id) + md)); if (insane() && G.game.stuck < 25) { /* si parte al massimo e, se il cliente non ne esce, la presa si allenta un po' a ogni reso */ const k = G.insane.grip; o = t === this.last && !t.ground && k > 0.6 ? 1 : Math.min(0.95, o * (1 + 0.7 * k) + 0.16 * k); } else if (t === this.last) o *= 0.45; t.evil = Math.random() < o; } else t.evil = true; }
    for (const g of L.casts) { const a = g.t.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } if (this.last && a.length > g.hi) a.sort((x, y) => (insane() ? -1 : 1) * (+(x === this.last) - +(y === this.last))); if (this.trail.length > 8 && a.length > g.hi && Math.random() < 0.45) { const near = new Map(a.map((t) => [t, Math.min(...this.trail.map(([x, z]) => Math.hypot(t.x - x, t.z - z))) + rand(0, 1.6) + (t === this.last ? 9 : 0)])); a.sort((x, y) => near.get(x)! - near.get(y)!); } const n = insane() ? (G.game.stuck < 6 && !a.some((t) => /^Nano/.test(t.name)) && a.length > g.hi + 1 && !a.some((t) => t.ground) ? g.hi + 1 : g.hi) : md < 0 ? g.lo : md > 0 ? g.hi : Math.round(rand(g.lo - 0.49, g.hi + 0.49)); a.forEach((t, i) => (t.evil = i < n)); }
    for (const f of L.mut) f();
  }
  newLife() { if (this.moodN > 0 && this.lifeT > 0) this.moodN--; this.lifeT = 0; this.idleT = 0; this.nextT = rand(7, 13); for (const m of this.msl) { m.on = false; m.m.visible = false; } this.cookie(false); this.endGags(); this.drawBoard(); }

  // ───────────── morte ─────────────
  say(t: string, sec = 3) { G.audio.sfx('bell', 0.5); G.hud.say(t, sec); }
  private line(a: string[]) { let s = pick(a); for (let i = 0; i < 6 && this.said.includes(s); i++) s = pick(a); this.said.push(s); if (this.said.length > 24) this.said.shift(); return T(s); }
  death(kind: string, cause: string, by: Trap | null) {
    const d = G.save.d, n = d.killers[cause] ?? 1; this.last = by; this.killedBy = cause; this.shot = 0.34; this.shotCause = cause;
    const old = this.price(d.deaths - 1), now = this.price(d.deaths), s = $('reso'); s.innerHTML = '<b></b><i></i><u><s></s><em></em></u>'; s.children[0].textContent = T('RESO N. {n}', { n: d.deaths }); s.children[1].textContent = T('Motivo: {r}', { r: T(pick(LN.REASON[kind] ?? LN.REASON.fall)) }); s.querySelector('s')!.textContent = old; s.querySelector('em')!.textContent = now; s.style.setProperty('--r', rand(-9, 7) + 'deg'); s.classList.remove('in'); void s.offsetWidth; s.classList.add('in');
    // il pubblico ride
    const p = G.player.pos; for (const t of G.level.traps) if (!t.dead && Math.hypot(t.hx - p.x, t.hz - p.z) < 10) t.giggle = rand(0.7, 1.6); G.audio.sfx('laugh', 0.8);
    const f = G.level.flags[d.flag + 1], near = f && Math.hypot(f.x - p.x, f.z - p.z) < 6; if (Math.random() < 0.62) { const t = this.lifeT < 3 ? this.line(LN.QUICK) : near ? this.line(LN.CLOSE) : n > 2 && Math.random() < 0.55 ? this.line(LN.REPEAT).replace('{k}', T(cause)).replace('{n}', String(n)) : this.line(LN.GENERIC); setTimeout(() => G.hud.say(t, 3.4), 520); }
  }
  /** Il valore del cliente: cala a ogni reso, poi si paga per farsi portare via. */
  price(n: number) { if (n < 72) return euro(49.99 * 0.94 ** n); if (n < 90) return T('OMAGGIO'); return euro((89 - n) * 0.5); }
  checkpoint() { this.saveAlbum(); if (G.level.id === 10 || G.level.id === 11) { this.say(pick(['Continui così. Davvero.', 'Siamo fieri di lei. Ci imbarazza ammetterlo.', 'Numeretto valido. Nessun trucco.']), 2.8); return; } if (Math.random() < 0.6) this.say(this.line(LN.WIN), 2.8); }

  // ───────────── molestie continue ─────────────
  /** Dimenticarsi di essere odiati non è possibile: ogni pochi secondi succede qualcosa. */
  step(dt: number) {
    const P = G.player, L = G.level; for (const m of this.msl) if (m.on) this.fly(m, dt); if (this.shot > 0) this.shot -= dt; if (this.runaway > 0 && (this.runaway -= dt) <= 0) this.endGags(); if (this.dark > 0 && (this.dark -= dt) <= 0) document.body.classList.remove('is-shade');
    if (P.state !== 'alive' || !L.nag || G.game.ending) return; this.lifeT += dt; if ((this.trailT -= dt) < 0) { this.trailT = 0.35; this.trail.push([P.pos.x, P.pos.z]); if (this.trail.length > 70) this.trail.shift(); } const pc = this.pace; if (pc <= 0) { this.idleT = 0; if ((this.nextT -= dt) < 0) { this.nextT = rand(3.5, 6.5); this.boo(); } return; } const mv = Math.hypot(P.pos.x - this.lastPos.x, P.pos.z - this.lastPos.z); this.lastPos.copy(P.pos); this.idleT = mv < 0.004 ? this.idleT + dt : 0; if (this.idleT > 7) { this.idleT = -9; if (Math.random() < 0.5) this.pillow(); else this.say(this.line(LN.IDLE)); }
    if ((this.wakeT -= dt) < 0) { const mad = insane(); this.wakeT = (mad && G.game.stuck < 14 ? rand(1.3, 2.4) : rand(3, 5.5)) / pc; if (pc > 0.5) this.wake(); }
    if ((this.nextT -= dt) > 0 || P.sheltered) return; this.nextT = ((insane() && G.game.stuck < 20 ? rand(3.4, 6.5) : rand(6, 12)) * L.nag) / pc; const k = Math.random() * (pc < 1 ? 0.6 : 1); if (k < 0.42) this.pillow(insane() ? 2 : 1); else if (k < 0.6) this.say(this.line(LN.AMBIENT), 3.2); else if (k < 0.72 && this.bannerN < 6) this.cookie(true); else if (k < 0.84) this.boo(); else if (k < 0.92 && G.save.d.deaths > 8) this.shade(); else this.pillow(2);
  }
  /** Più a lungo si resta vivi, più innocenti cambiano idea. */
  private wake() { const p = G.player.pos, a = G.level.traps.filter((t) => !t.evil && !t.dead && !t.ground && t.odds > 0 && t.odds < 1 && Math.hypot(t.x - p.x, t.z - p.z) < 9 && Math.hypot(t.x - p.x, t.z - p.z) > 3.2 && Math.abs(t.y - p.y) < 1.5 && !G.level.casts.some((g) => g.t.includes(t) && g.t.filter((q) => q.evil).length > g.hi)); if (a.length) pick(a).evil = true; }
  /** Ciabatte e cuscini da fuori campo: non uccidono, ma ti stendono. */
  pillow(n = 1) { const p = G.player; for (let i = 0; i < n; i++) { const q = this.msl.find((m) => !m.on); if (!q) return; const a = rand(TAU), T = rand(0.75, 1.1); q.on = true; q.t = -i * 0.4; q.T = T; q.h = rand(1.6, 3); q.a.set(p.pos.x + Math.sin(a) * 9, p.pos.y + 2.5, p.pos.z + Math.cos(a) * 9); q.b.set(p.pos.x + p.vel.x * T * rand(0.4, 1), p.pos.y + 0.7, p.pos.z + p.vel.z * T * rand(0.4, 1)); } G.audio.sfx('throw', 0.8); }
  private fly(q: Missile, dt: number) { q.t += dt; if (q.t < 0) return; const k = q.t / q.T, m = q.m; m.visible = true; m.position.lerpVectors(q.a, q.b, k); m.position.y += Math.sin(Math.min(k, 1) * Math.PI) * q.h; m.rotation.x += dt * 9; m.rotation.y += dt * 5; if (k < 1) return; const P = G.player; if (P.state === 'alive' && Math.hypot(P.pos.x - m.position.x, P.pos.z - m.position.z) < 0.75 && Math.abs(P.pos.y + 0.7 - m.position.y) < 1.1) { const dx = q.b.x - q.a.x, dz = q.b.z - q.a.z, d = Math.hypot(dx, dz) || 1; G.haptics.play('pillow'); P.stun(0.55, (dx / d) * 3.4, (dz / d) * 3.4); this.combo(); G.audio.sfx('smack'); if (Math.random() < 0.4) G.hud.say(this.line(LN.HURT), 1.2); } G.fx.dust(m.position.x, m.position.y, m.position.z, 5); q.on = false; m.visible = false; }
  /** Sei a terra? Il mobile più vicino ne approfitta. */
  combo() { const p = G.player.pos, a = G.level.traps.filter((t) => t.poke && !t.dead && t.st === 0 && t.odds > 0 && Math.hypot(t.hx - p.x, t.hz - p.z) < 5 && Math.abs(t.y - p.y) < 1.5); if (!a.length || G.player.sheltered || (!insane() && Math.random() > 0.7)) return; const t = pick(a); t.evil = true; t.st = 1; t.tm = 0; }
  /** Un arredo innocuo fa finta di attaccare. */
  boo() { const p = G.player.pos; let b: Trap | null = null, bd = 6; for (const t of G.level.traps) { const d = Math.hypot(t.hx - p.x, t.hz - p.z); if (!t.dead && !t.evil && d < bd) { bd = d; b = t; } } if (b) { (b as Trap).giggle = 1.1; G.audio.sfx('growl', this.pace > 0 ? 0.7 : 0.35); G.audio.sfx('creak', 0.8); } else if (this.pace > 0) this.pillow(); }
  /** Tastiera e controller: E (o Y) preme il primo pulsante del banner, che può sempre scansarsi. */
  nudge() { const q = this.bannerEl?.querySelector('button'); q?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return !!q; }
  /** Banner dei biscotti: copre lo schermo e il gioco non si ferma. */
  cookie(on: boolean) {
    if (!on) { this.bannerEl?.remove(); this.bannerEl = null; return; } if (this.bannerEl || performance.now() - this.lastBan < 45000) return; this.lastBan = performance.now(); this.bannerN++; const b = el('div', 'cookie', '<p></p><div></div>'), Q = pick([['Questo negozio usa biscotti. Alcuni sono avvelenati.', 'Accetto', 'Accetto di più'], ['Iscriviti alla newsletter! Riceverai insulti ogni ora.', 'Sì', 'Assolutamente sì'], ['Vuole aggiungere una garanzia sulla sua dignità? 399 €', 'No, non ne ho', 'Troppo tardi'], ['Il suo giudizio conta! (Non è vero.)', 'Chiudi', 'Chiudi, ma con rispetto']]);
    b.querySelector('p')!.textContent = T(Q[0]); const w = b.querySelector('div')!; let dodge = 1 + ((Math.random() * 2) | 0); for (const l of Q.slice(1)) { const e = el('button'); e.textContent = T(l); e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ev.preventDefault(); if (dodge-- > 0) { G.audio.sfx('giggle'); w.classList.toggle('flip'); return; } G.audio.sfx('skip'); this.cookie(false); }); w.append(e); } b.addEventListener('pointerdown', (e) => e.stopPropagation()); $('ui').append(b); this.bannerEl = b; G.audio.sfx('alert', 0.6); setTimeout(() => { if (this.bannerEl === b) this.cookie(false); }, 9000);
  }
  /** Il pulsante Salta si rifiuta di stare fermo. */
  shyButton(sec = 9) { this.runaway = sec; document.body.classList.add('is-shy'); G.hud.say('Il pulsante Salta ha chiesto il trasferimento.', 2.6); this.hop(); }
  hop() { if (this.runaway <= 0) return; const j = document.querySelector<HTMLElement>('#btns .jump'); if (j) j.style.translate = `${-rand(0, 150)}px ${-rand(0, 130)}px`; }
  private endGags() { this.runaway = 0; document.body.classList.remove('is-shy', 'is-shade'); this.dark = 0; const j = document.querySelector<HTMLElement>('#btns .jump'); if (j) j.style.translate = ''; }
  /** Un paralume in testa: si vede solo un cerchietto. */
  shade(sec = 4.5) { if (this.dark > 0) return; this.dark = sec; document.body.classList.add('is-shade'); G.audio.sfx('clack'); G.hud.say('Le abbiamo messo un paralume. Le dona.', 2.4); }

  // ───────────── bacheca dei resi ─────────────
  /** Chiamata subito dopo il disegno del fotogramma: ritaglia la figuraccia. */
  capture(r: THREE.WebGLRenderer, cam: THREE.Camera) {
    if (this.shot > 0 || this.shot < -0.5 || !this.shotCause) return; const c = this.shotCause; this.shotCause = ''; this.shot = -1; const v = new THREE.Vector3().copy(G.player.corpse.root.position).project(cam), W = r.domElement.width, H = r.domElement.height, h = H * 0.46, w = (h * 4) / 3; const x = clamp(((v.x + 1) / 2) * W - w / 2, 0, Math.max(0, W - w)), y = clamp(((1 - v.y) / 2) * H - h * 0.62, 0, Math.max(0, H - h));
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120; try { cv.getContext('2d')!.drawImage(r.domElement, x, y, Math.min(w, W), h, 0, 0, 160, 120); } catch { return; } this.photos.push({ cv, cause: c, n: G.save.d.deaths, u: cv.toDataURL('image/jpeg', 0.72) }); if (this.photos.length > 48) this.photos.splice((Math.random() * 40) | 0, 1);
  }
  /** Le ultime 16 foto sopravvivono alla chiusura del gioco. Il protagonista no. */
  saveAlbum() { if (G.save.frozen) return; try { localStorage.setItem(ALBUM, JSON.stringify(this.photos.slice(-16).map((p) => ({ c: p.cause, n: p.n, u: p.u })))); } catch { /* spazio esaurito: niente ricordi */ } }
  forget() { this.photos = []; this.saveAlbum(); this.drawBoard(); }
  private loadAlbum() { try { const a = JSON.parse(localStorage.getItem(ALBUM) ?? '[]') as { c: string; n: number; u: string }[]; for (const q of a) { if (typeof q.u !== 'string' || !q.u.startsWith('data:image/')) continue; const cv = document.createElement('canvas'), im = new Image(); cv.width = 160; cv.height = 120; this.photos.push({ cv, cause: String(q.c), n: +q.n, u: q.u }); im.onload = () => { cv.getContext('2d')!.drawImage(im, 0, 0); if (q === a[a.length - 1]) this.drawBoard(); }; im.src = q.u; } } catch { /* album illeggibile: si ricomincia */ } }
  drawBoard() {
    const c = this.board.getContext('2d')!, p = this.photos[this.photos.length - 1]; c.fillStyle = '#fff4dc'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#e5383b'; c.fillRect(0, 0, 256, 34); c.fillStyle = '#fff'; c.font = '24px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T('CLIENTE DEL MESE'), 128, 19, 244);
    if (p) { c.drawImage(p.cv, 34, 40, 188, 118); c.strokeStyle = '#23232d'; c.lineWidth = 4; c.strokeRect(34, 40, 188, 118); c.fillStyle = '#23232d'; c.font = '19px "Lilita One", sans-serif'; c.fillText(T('Reso n. {n}: {c}', { n: p.n, c: T(p.cause) }), 128, 176, 240); } else { c.fillStyle = '#c9b88f'; c.fillRect(34, 40, 188, 118); c.fillStyle = '#23232d'; c.font = '64px "Lilita One", sans-serif'; c.fillText('?', 128, 102); c.font = '19px "Lilita One", sans-serif'; c.fillText(T('Presto la sua foto qui'), 128, 176, 240); } this.tex.needsUpdate = true;
  }
  get enemy() { return this.killedBy; }
}
void F;
