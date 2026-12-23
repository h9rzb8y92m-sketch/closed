// Modalità sviluppatore: le trappole attaccano come sempre, ma i colpi si contano invece di uccidere.
// Lavora su una copia dei progressi: il salvataggio vero resta congelato e torna intatto all'uscita.
import { view } from '../core/Screen';
import * as THREE from 'three';
import { G } from '../core/ctx';
import { clamp } from '../core/util';
import type { SaveData } from '../core/SaveManager';
import { T } from '../core/i18n';
import { $, el, tap } from './HUD';

/** Attrezzi che un giocatore avrebbe arrivando a quel numeretto: [reparto, numeretto da cui li possiede]. */
const GAINS: [string, number, number][] = [['tool', 3, 2], ['mobile', 5, 4], ['smonta', 6, 5]];
function loadout(id: number, flag: number) { const got = GAINS.filter(([, f, n]) => id > f || (id === f && flag >= n)); return { skills: ['salto', ...got.map(([k]) => k).filter((k) => k !== 'tool')], tool: got.some(([k]) => k === 'tool'), f: got.map(([k, f]) => `${f}.${k}`) }; }
const VIEWS = [1, 1.7, 2.6];

export class DevMode {
  on = false; names = false; view = 0;
  /** colpi per reparto: nome della trappola → quante volte avrebbe ucciso */ hits: Record<number, Record<string, number>> = {};
  private real: SaveData | null = null; private box = el('div', 'dev'); private bar = el('div', 'devbar'); private chip = el('div', 'devchip'); private hitEl = el('div', 'devhit'); private tags = el('div', 'devtags'); private pool: HTMLElement[] = []; private hitT = 0; private chipT = 0; private last = 0;
  private map: HTMLElement | null = null; private v = new THREE.Vector3(); private viewBtn!: HTMLElement; private nameBtn!: HTMLElement;

  private labels: [HTMLElement, string][] = [];
  constructor() {
    const b = (l: string, f: () => void) => { const e = tap(el('button', '', T(l)), () => { G.audio.sfx('skip'); f(); }); this.labels.push([e, l]); e.addEventListener('pointerdown', (ev) => ev.stopPropagation()); this.bar.append(e); return e; };
    b('Mappa', () => this.openMap()); this.viewBtn = b('Vista', () => this.setView((this.view + 1) % VIEWS.length)); this.nameBtn = b('Nomi', () => { this.names = !this.names; this.nameBtn.classList.toggle('on', this.names); }); b('Riarma', () => this.rearm());
    this.box.append(this.tags, this.bar, this.chip, this.hitEl); this.box.hidden = true; $('hud').append(this.box);
  }

  enable() {
    if (this.on) return; G.save.write(); this.real = G.save.d; G.save.frozen = true; const d = (G.save.d = structuredClone(this.real)); d.deaths = 0; d.killers = {}; d.time = 0; d.finished = true; d.best = 8; this.hits = {}; this.on = true; this.box.hidden = false; this.relabel(); document.body.classList.add('is-dev');
    G.hud.refresh(); if (G.game.state === 'title') G.game.title(); else G.hud.say('Modalità sviluppatore: ti colpiscono, ma non muori.', 3);
  }
  disable() {
    if (!this.on) return; const back = () => {
      const { lang, mute, noMusic, vib, lowfx } = G.save.d; G.save.d = Object.assign(this.real!, { lang, mute, noMusic, vib, lowfx }); this.real = null; G.save.frozen = false; this.on = false; this.names = false; this.nameBtn.classList.remove('on'); this.setView(0); this.box.hidden = true; document.body.classList.remove('is-dev'); G.save.write();
    };
    if (G.game.state === 'title') { back(); G.game.title(); } else { G.player.state = 'lock'; G.game.toTitle(back); }
  }
  toggle() { if (this.on) this.disable(); else this.enable(); }

  /** Va a un reparto e a un numeretto con l'equipaggiamento giusto per quel punto. */
  go(id: number, flag = 0) { this.equip(id, flag); G.game.goto(id, '', { flag }); }
  equip(id: number, flag: number) { const d = G.save.d, o = loadout(id, flag); G.save.clearFloor(id); d.tool = o.tool; d.skills = [...o.skills]; for (const k of o.f) d.flags[k] = 1; }
  setView(i: number) { this.view = i; G.cam.mul = VIEWS[i]; this.viewBtn.textContent = T('Vista {n}×', { n: i + 1 }); this.viewBtn.classList.toggle('on', i > 0); }
  /** Etichette nella lingua corrente. */
  relabel() { for (const [e, l] of this.labels) e.textContent = l.startsWith('Vista') ? T('Vista {n}×', { n: this.view + 1 }) : T(l); this.last = 0; }
  /** Senza morti le trappole a colpo singolo non si ricaricherebbero mai. */
  rearm() { G.level.resetTraps(); G.hud.say('Trappole riarmate.', 1.4); }

  hit(cause: string) {
    const id = G.save.d.floor, h = (this.hits[id] ??= {}); h[cause] = (h[cause] ?? 0) + 1; G.save.d.deaths++; G.hud.deaths(G.save.d.deaths, true); this.hitEl.textContent = T(cause); this.hitEl.classList.add('in'); this.hitT = 2.2;
  }
  /** Classifica dei colpi nel reparto corrente. */
  summary() { return Object.entries(this.hits[G.save.d.floor] ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${T(k)} ×${n}`).join(', ') || 'Nessuno, per ora'; }
  private nearest(x: number, z: number) { let b = 0, bd = 1e9; G.level.flags.forEach((f, i) => { const d = Math.hypot(f.sx - x, f.sz - z); if (d < bd) { bd = d; b = i; } }); return b; }

  /** Chiamata dopo ogni fotogramma: etichette, posizione, spostamento della mappa. */
  frame(dt: number) {
    if (!this.on || !G.level) return; const p = G.player.pos;
    if (this.hitT > 0 && (this.hitT -= dt) <= 0) this.hitEl.classList.remove('in');
    if ((this.chipT -= dt) <= 0) { this.chipT = 0.2; const id = G.save.d.floor, n = G.level.flags.length; this.chip.textContent = `${id === 9 ? T('Svendita') : id === 8 ? T('Finale') : T('Reparto {n}', { n: id })}${n ? ' · ' + T('numeretto {n}', { n: this.nearest(p.x, p.z) + 1 }) : ''} · x ${Math.round(p.x)}, z ${Math.round(p.z)}`; }
    const m = G.cam.map; if (m) { const k = m.d * 0.9 * dt; m.x += G.input.x * k; m.z += G.input.z * k; this.placeMarks(); }
    this.drawNames(!!m);
  }
  private project(x: number, y: number, z: number) { const v = this.v.set(x, y, z).project(G.cam.cam); return v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 ? null : [((v.x + 1) / 2) * view.w, ((1 - v.y) / 2) * view.h]; }
  private drawNames(all: boolean) {
    let n = 0;
    if (this.names) {
      const p = G.player.pos, c = all && G.cam.map ? G.cam.map : p, R = all ? G.cam.map!.d : 13 * VIEWS[this.view], near = G.level.traps.filter((t) => !t.dead && !t.hidden).map((t) => [Math.hypot(t.hx - c.x, t.hz - c.z), t] as const).filter((q) => q[0] < R).sort((a, b) => a[0] - b[0]).slice(0, all ? 40 : 16);
      for (const [, t] of near) { const q = this.project(t.hx, t.hy + 1.3, t.hz); if (!q) continue; const e = (this.pool[n] ??= this.tags.appendChild(el('span'))); n++; e.hidden = false; const nm = T(t.name); if (e.textContent !== nm) e.textContent = nm; e.style.transform = `translate(${q[0].toFixed(0)}px,${q[1].toFixed(0)}px) translate(-50%,-100%)`; }
    }
    for (let i = n; i < this.last; i++) this.pool[i].hidden = true; this.last = n;
  }

  // ───────────── mappa ─────────────
  private marks: { e: HTMLElement; x: number; y: number; z: number }[] = [];
  private placeMarks() { for (const m of this.marks) { const q = this.project(m.x, m.y, m.z); m.e.hidden = !q; if (q) m.e.style.transform = `translate(${q[0].toFixed(0)}px,${q[1].toFixed(0)}px) translate(-50%,${m.e.className === 'me' ? '45%' : '-100%'})`; } }
  openMap() {
    if (this.map || G.game.state !== 'play' || G.game.transitioning || G.game.inUI) return; const L = G.level, p = G.player.pos, M = (G.cam.map = { x: p.x, y: p.y, z: p.z, d: 46 }), o = (this.map = el('div', 'devmap', `<div class="top"><p>${T('Trascina per spostarti, pizzica per ingrandire. Tocca un punto o un numeretto per andarci.')}</p></div>`)); this.marks = []; document.body.classList.add('is-map');
    // gli arredi lontani dal giocatore dormono e sono invisibili: per la mappa si mostrano tutti
    for (const t of L.traps) if (!t.awake) { if (!t.dead) t.tick(0); t.root.visible = !t.hidden; }
    let open = true; const close = () => { if (!open) return; open = false; G.cam.map = null; this.map = null; this.marks = []; o.remove(); document.body.classList.remove('is-map'); for (const t of L.traps) t.root.visible = t.awake && !t.hidden; G.game.popUI(); G.cam.snap(p); }; G.game.pushUI(close);
    const mark = (cls: string, txt: string, x: number, y: number, z: number, f: (() => void) | null) => { const e = el('button', cls, T(txt)); if (f) tap(e, () => { G.audio.sfx('select'); close(); f(); }); else e.style.pointerEvents = 'none'; e.addEventListener('pointerdown', (ev) => ev.stopPropagation()); o.append(e); this.marks.push({ e, x, y, z }); };
    L.flags.forEach((f, i) => mark('flag', String(i + 1), f.sx, f.y + 1, f.sz, () => this.go(G.save.d.floor, i))); for (const i of L.items) if ((i as { hat?: string }).hat) mark('hat', 'Cappello', i.x, i.y + 1, i.z, null); mark('me', 'Tu', p.x, p.y + 1.6, p.z, null);
    const zoom = (k: number) => { M.d = clamp(M.d * k, 12, 130); }; const top = o.querySelector('.top')!; for (const [l, a, f] of [['−', 'Allontana', () => zoom(1.35)], ['+', 'Avvicina', () => zoom(1 / 1.35)], ['X', 'Chiudi mappa', close]] as [string, string, () => void][]) { const e = tap(el('button', l === 'X' ? 'x' : '', l), f); e.setAttribute('aria-label', T(a)); e.addEventListener('pointerdown', (ev) => ev.stopPropagation()); top.append(e); }
    const P = new Map<number, [number, number]>(); let moved = 0, multi = false; const gap = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    o.addEventListener('pointerdown', (e) => { if (!P.size) { moved = 0; multi = false; } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) multi = true; try { o.setPointerCapture(e.pointerId); } catch { /* puntatore già rilasciato */ } });
    o.addEventListener('pointermove', (e) => {
      const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1], g0 = P.size === 2 ? gap() : 0; q[0] = e.clientX; q[1] = e.clientY; moved += Math.hypot(dx, dy);
      if (P.size === 2) { const g = gap(); if (g > 8 && g0 > 8) zoom(g0 / g); } const u = (2 * M.d * Math.tan((G.cam.cam.fov * Math.PI) / 360)) / view.h / P.size; M.x -= dx * u; M.z -= (dy * u) / 0.88;
    });
    const up = (e: PointerEvent) => { if (!P.delete(e.pointerId) || P.size || e.type !== 'pointerup' || multi || moved > 9) return; const q = this.pick(e.clientX, e.clientY); if (!q) { G.audio.sfx('locked'); return; } close(); this.jumpTo(q); };
    o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up); o.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
    $('ui').append(o); this.placeMarks();
  }
  /** Segue il raggio del tocco finché incontra un pavimento. */
  private pick(cx: number, cy: number): THREE.Vector3 | null {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((cx / view.w) * 2 - 1, 1 - (cy / view.h) * 2), G.cam.cam); const o = r.ray.origin, d = r.ray.direction, q = new THREE.Vector3(); if (d.y > -0.05) return null;
    for (let t = 0, y = 0; t < 320; t += 0.12) { q.copy(o).addScaledVector(d, t); y = -Infinity; G.level.near(q.x, q.z, 0.05, (s) => { if (s.tag && s.tag !== 'ball' && q.x > s.x0 && q.x < s.x1 && q.z > s.z0 && q.z < s.z1 && q.y <= s.y1 && q.y > s.y1 - 0.4 && s.y1 > y) y = s.y1; }); if (y > -Infinity) return q.setY(y); if (q.y < G.level.killY) return null; }
    return null;
  }
  private jumpTo(q: THREE.Vector3) { const d = G.save.d, o = loadout(d.floor, this.nearest(q.x, q.z)); d.tool ||= o.tool; d.skills = [...new Set([...d.skills, ...o.skills])]; G.player.refreshLook(); G.hud.refresh(); G.player.place(q.x, q.y, q.z, 0); G.cam.snap(q); G.fx.dust(q.x, q.y + 0.3, q.z, 9); G.audio.sfx('poof'); }
}
