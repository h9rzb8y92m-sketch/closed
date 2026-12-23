// HUD minimalista: contatore morti, un solo pulsante menu, pulsanti contestuali, targhette e schermate.
import { G } from '../core/ctx';
import { ICON } from './icons';
import { openSurvey } from './Survey';
import { T, euro } from '../core/i18n';
import { openMenu } from './WardrobeMenu';
import type { Btn } from '../core/InputManager';

export const $ = (id: string) => document.getElementById(id)!;
export const el = (tag: string, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
/** Pulsante UI: risponde al tocco senza far partire il joystick. */
export const tap = (e: HTMLElement, f: () => void) => { e.addEventListener('click', (ev) => { ev.stopPropagation(); G.audio.unlock(); G.haptics.play('ui'); f(); }); return e; };

export class HUD {
  /** finge di aver perso i progressi (vedi Gags.replay) */ amnesia = false;
  private btn = {} as Record<Btn, HTMLElement>; private skull = $('skull'); private last = ''; private bubT = 0; private cardT = 0; private dlgCb: (() => void) | null = null; private dlgAt = 0; private q: string[] = [];
  constructor() {
    this.skull.innerHTML = '<s></s><b></b><span>0</span>'; $('menuBtn').innerHTML = ICON.menu;
    tap($('menuBtn'), () => { if (G.game.state === 'play') this.menu(); }); $('homeBtn').innerHTML = ICON.home; tap($('homeBtn'), () => this.quit()); for (const e of [$('menuBtn'), $('homeBtn')]) { e.tabIndex = -1; e.addEventListener('mousedown', (ev) => ev.preventDefault()); }
    for (const [b, l] of [['jump', 'Salta'], ['use', 'Smonta'], ['act', ''], ['power', 'Mobile']] as [Btn, string][]) { const e = document.createElement('div'); e.setAttribute('role', 'button'); e.className = `b ${b}`; e.innerHTML = `${ICON[b]}<span>${l}</span>`; e.hidden = true; $('btns').append(e); G.haptics.arm(e); G.input.bind(e, b); this.btn[b] = e; }
    $('dialog').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.closeDialog(); });
  }
  show(v: boolean) { $('hud').hidden = !v; if (!v) { this.bubT = this.cardT = 0.001; $('bubble').classList.remove('in'); $('card').classList.remove('in'); } }
  deaths(n: number, pop = false) { if (this.amnesia) n = 0; this.skull.lastElementChild!.textContent = n === 1 ? T('1 reso') : T('{n} resi', { n }); this.skull.children[0].textContent = n ? euro(49.99) : ''; this.skull.children[1].textContent = G.regia ? G.regia.price(n) : euro(49.99); if (pop) { this.skull.classList.remove('pop'); void this.skull.offsetWidth; this.skull.classList.add('pop'); } }
  /** Aggiorna i pulsanti contestuali solo quando cambia qualcosa. */
  update(dt: number, act: string | null) {
    const s = this.amnesia ? { ...G.save.d, tool: false, skills: ['salto'] } : G.save.d, k = !G.input.touch || G.input.pad, gp = G.input.pad, st = `${G.save.d.lang}|${act}|${s.tool}|${s.skills.join()}|${k}|${gp}|${G.player.disguise}`;
    if (st !== this.last) {
      this.last = st; const b = this.btn, cap = (t: string, key: string) => (k ? `${T(t)}<br><kbd>${T(key)}</kbd>` : T(t));
      b.act.hidden = !act; b.use.hidden = !s.tool; b.jump.hidden = !s.skills.includes('salto'); b.power.hidden = !s.skills.includes('mobile');
      b.act.children[1].innerHTML = cap(act ?? '', gp ? 'Y' : 'E'); b.use.children[1].innerHTML = cap('Smonta', gp ? 'X' : 'F'); b.jump.children[1].innerHTML = cap('Salta', gp ? 'A' : 'Spazio'); b.power.children[1].innerHTML = cap(G.player.disguise ? 'Umano' : 'Mobile', gp ? 'B' : 'Q');
      $('btns').classList.toggle('solo', !s.tool && !s.skills.length);
    }
    if (this.bubT > 0 && (this.bubT -= dt) <= 0) $('bubble').classList.remove('in');
    if (this.cardT > 0 && (this.cardT -= dt) <= 0) $('card').classList.remove('in');
  }
  refresh() { this.last = ''; this.deaths(G.save.d.deaths); }
  card(a: string, b: string) { $('card').innerHTML = '<i></i><b></b>'; $('card').children[0].textContent = T(a); $('card').children[1].textContent = T(b); $('card').classList.add('in'); this.cardT = 3.2; }
  /** Fumetto non bloccante (altoparlanti, pensieri). */
  say(t: string, sec = 3) { const b = $('bubble'); b.textContent = T(t); b.classList.add('in'); this.bubT = sec; }
  dialog(text: string, title = '', cb?: () => void) {
    const d = $('dialog'); d.innerHTML = ''; const p = el('div', '', `<h4></h4><p></p><small>${T(G.input.touch ? 'Tocca per continuare' : G.input.pad ? 'A per continuare' : 'Clic o E per continuare')}</small>`); p.querySelector('h4')!.textContent = T(title); p.querySelector('p')!.textContent = T(text); d.append(p); d.hidden = false; this.dlgCb = cb ?? null; this.dlgAt = performance.now(); G.game.pushUI(() => this.closeDialog());
  }
  closeDialog() { if ($('dialog').hidden || performance.now() - this.dlgAt < 220) return; $('dialog').hidden = true; G.audio.sfx('skip'); G.game.popUI(); const c = this.dlgCb; this.dlgCb = null; c?.(); }
  found(t: string, sub: string) { const f = $('found'); f.innerHTML = '<div><b></b><span></span></div>'; f.querySelector('b')!.textContent = T(t); f.querySelector('span')!.textContent = T(sub); f.hidden = false; }
  hideFound() { $('found').hidden = true; }
  flash(c = '#fff', ms = 160) { const f = $('flash'); f.style.transition = 'none'; f.style.background = c; f.style.opacity = '.75'; requestAnimationFrame(() => { f.style.transition = `opacity ${ms}ms`; f.style.opacity = '0'; }); }
  shutter(down: boolean, kind: '' | 'plain' | 'sky' = '') { const s = $('shutter'); s.className = (down ? 'down ' : '') + kind; }
  boss(hp: number, max: number) { const b = $('boss'); b.hidden = hp < 0; if (hp >= 0) b.innerHTML = `<span>${T('IL RECLAMO')}</span>` + Array.from({ length: max }, (_, i) => `<i class="${i < hp ? '' : 'off'}"></i>`).join(''); }
  /** Casetta: si esce verso il menu principale da qualunque punto, con una sola conferma e la partita salvata. */
  quit() {
    const g = G.game; if (g.state !== 'play' || g.inUI || g.transitioning) return; G.save.write(); const v = el('div', 'veil', `<div class="ask"><h3>${T('Torni al menu principale?')}</h3><p>${T(G.dev.on ? 'Resti in modalità sviluppatore' : 'La partita è salvata: riprenderai dall’ultimo numeretto. I mobili aspettano.')}</p><div></div></div>`), w = v.querySelector('.ask > div')!; const close = () => { v.remove(); g.popUI(); };
    w.append(tap(el('button', '', T('Menu principale')), () => { close(); g.toTitle(); }), tap(el('button', 'alt', T('Resto qui')), () => { G.audio.sfx('skip'); close(); G.wits.stayed(); })); $('ui').append(v); g.pushUI(close); G.audio.sfx('skip');
  }
  survey(set: string, done?: () => void) { openSurvey(set, done); } menu(tab?: string) { openMenu(tab); }
  /** Suggerimento sui comandi, solo nei primi passi: resta finché il giocatore non ha capito. */
  hint(k: 'walk' | 'jump' | null) {
    const e = $('hint'); e.classList.toggle('in', !!k); this.btn.jump.classList.toggle('tip', k === 'jump'); if (!k) return; const gp = G.input.pad, t = G.input.touch && !gp;
    e.innerHTML = (k === 'walk' ? (t ? '<i class="joy"></i>' : gp ? '<i class="joy"></i>' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>') : t ? '' : `<kbd>${gp ? 'A' : T('Spazio')}</kbd>`) + '<span></span>'; e.querySelector('span')!.textContent = T(k === 'walk' ? (t ? 'Trascina il pollice a sinistra per camminare' : gp ? 'Levetta sinistra per camminare' : 'Per camminare (vanno bene anche le frecce)') : t ? 'Premi Salta per scavalcare' : 'Per scavalcare');
  }
  /** coda di annunci usata dalle scene */
  queue(...t: string[]) { this.q.push(...t); if (this.q.length) this.say(this.q.shift()!, 3); }
}
