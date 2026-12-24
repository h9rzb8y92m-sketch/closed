// Menu pausa: guardaroba cappelli, bacheca dei resi, selezione reparti, opzioni.
import { detail } from '../core/Detail';
import { PC } from '../core/Desktop';
import { SAFARI, turbo } from '../core/Turbo';
import * as THREE from 'three';
import { G } from '../core/ctx';
import { $, el, tap } from './HUD';
import { QUESTS } from '../levels/Quests';
import { NOOKS, STAMPS, stamps, TUNNELS } from '../levels/Explore';
import { HATS, hatGeometry } from '../graphics/Hero';
import { mesh } from '../graphics/Shape';
import { FLOORS, rank } from '../levels';
import { tier } from '../core/Regia';
import { LANGS, T } from '../core/i18n';
import { VITI, viti } from '../levels/Secrets';

let thumbs: Record<string, string> | null = null;
/** Miniature 3D dei cappelli, disegnate una volta sola con il renderer del gioco. */
function hatThumbs() {
  if (thumbs) return thumbs; thumbs = {}; const r = G.game.renderer, S = 160, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20), out = document.createElement('canvas'); out.width = out.height = S; const c = out.getContext('2d')!; const size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
  sc.add(new THREE.HemisphereLight(0xffffff, 0xc0b0a0, 2)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(-2, 4, 3); sc.add(d); cam.position.set(0, 1.05, 2.75); cam.lookAt(0, 0.19, 0); const col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha();
  r.setPixelRatio(1); r.setSize(S, S, false); r.setClearColor(0x000000, 0);
  for (const h of HATS) { const m = mesh(hatGeometry(h.id), false); m.rotation.y = 0.35; sc.add(m); r.render(sc, cam); c.clearRect(0, 0, S, S); c.drawImage(r.domElement, 0, 0, S, S); thumbs[h.id] = out.toDataURL('image/png'); sc.remove(m); }
  r.setClearColor(col, al); r.setPixelRatio(pr); r.setSize(size.x, size.y, false); G.game.render(0); return thumbs;
}

/** Le miniature si disegnano durante il primo caricamento, non alla prima apertura del menu. */
export const warmMenu = () => { hatThumbs(); };
export function openMenu(tab = 'cappelli') {
  const veil = el('div', 'veil'), p = el('div', 'panel'); veil.append(p); $('ui').append(veil); const title = G.game.state === 'title'; let closed = false;
  const close = () => { if (closed) return; closed = true; veil.remove(); G.save.write(); G.game.popUI(); G.hud.refresh(); }; G.game.pushUI(close); G.audio.sfx('select');
  const draw = () => {
    p.innerHTML = ''; const tabs = el('div', 'tabs'), body = el('div', 'scroll'); p.append(tabs, body);
    for (const [k, l] of [['cappelli', 'Cappelli'], ['bacheca', 'Bacheca'], ['reparti', 'Reparti'], ['viti', 'Segreti'], ['opzioni', title || innerWidth < 520 ? 'Opzioni' : 'Pausa e audio']]) { const b = el('button', k === tab ? 'on' : '', T(l)); tap(b, () => { tab = k; G.audio.sfx('skip'); draw(); }); tabs.append(b); }
    const x = el('button', 'x', 'X'); x.setAttribute('aria-label', T('Chiudi')); tap(x, close); tabs.append(x); const s = G.save.d;
    if (tab === 'cappelli') {
      const H = hatThumbs(), g = el('div', 'hats'); body.append(el('p', '', `<b>${T('Guardaroba:')}</b> ${T('{n}/8 cappelli trovati. Si indossano anche da morti.', { n: s.hats.length })}`), g); (body.firstElementChild as HTMLElement).style.margin = '0 0 10px';
      const mk = (id: string, img: string, name: string, ok: boolean) => { const b = el('button', `${s.hat === id ? 'on' : ''} ${ok ? '' : 'no'}`, `${img ? `<img alt="" src="${img}">` : ''}<span>${name}</span>`); if (ok) tap(b, () => { s.hat = id; G.player.refreshLook(); G.audio.sfx('poof'); G.save.write(); draw(); }); g.append(b); };
      mk('', '', T('Capelli naturali'), true); for (const h of HATS) { const ok = s.hats.includes(h.id); if (h.floor > 90 && !ok && stamps() < 8) continue; mk(h.id, H[h.id], ok ? T(h.name) : h.floor > 90 ? T('??? · Tessera completa') : h.floor > 7 ? T('??? · Reparto finale') : T('??? · Reparto {n}', { n: h.floor }), ok); }
    } else if (tab === 'bacheca') {
      const Q = tier(s.deaths), c = el('div', 'tess', `<div><b></b><span></span></div><div><b></b><span>${T('valore attuale')}</span></div><div><b></b><span>${T('portato in braccio')}</span></div>`), q = c.querySelectorAll('b'), k = Object.entries(s.killers).sort((a, b) => b[1] - a[1]).slice(0, 5); q[0].textContent = Q.name; q[1].textContent = G.regia.price(s.deaths); q[2].textContent = String(s.carried); c.querySelector('span')!.textContent = Q.next; body.append(c);
      const kl = el('ol', 'foes'); for (const [n, x] of k) { const li = el('li'); li.append(T(n), el('b', '', String(x))); kl.append(li); } body.append(el('h4', '', T('I suoi aguzzini')), k.length ? kl : el('p', '', T('Ancora nessuno. I mobili si stanno organizzando.')), el('h4', '', T('Foto ricordo')));
      const g = el('div', 'album'); for (const f of G.regia.photos.slice().reverse()) { const e = el('figure', '', '<img alt=""><figcaption></figcaption>'); e.querySelector('img')!.src = f.u; e.querySelector('figcaption')!.textContent = T('N. {n}: {c}', { n: f.n, c: T(f.cause) }); e.style.rotate = ((f.n * 37) % 7) - 3 + 'deg'; g.append(e); } body.append(G.regia.photos.length ? g : el('p', '', T('Le foto dei suoi momenti migliori compariranno qui. Cioè tutte le volte che muore.')));
    } else if (tab === 'reparti') {
      const g = el('div', 'floors'); body.append(g); for (const f of FLOORS.filter((q) => q.sel || G.dev.on || (q.id === 10 && viti() === 8))) { const ok = f.id === 10 || rank(f.id) <= rank(s.best) || s.finished || G.dev.on, b = el('button', '', `${T(f.where)}<b>${T(ok ? f.title : 'Chiuso al pubblico')}</b>`) as HTMLButtonElement; b.disabled = !ok; b.style.background = f.color; tap(b, () => { close(); if (G.dev.on) { G.dev.go(f.id); return; } G.save.clearFloor(f.id); G.game.goto(f.id); }); g.append(b); }
    } else if (tab === 'viti') {
      const k = viti(), g = el('div', 'viti'); body.append(el('p', '', `<b>${T('Viti avanzate:')}</b> ${T(k === 8 ? 'otto su otto. Il Reparto 0 è aperto: lo trova fra i reparti.' : '{n} su 8. Ce n’è una in ogni reparto, dietro un passaggio che nessuno le ha indicato.', { n: k })}`), g); (body.firstElementChild as HTMLElement).style.margin = '0 0 10px';
      for (const v of VITI) { const ok = s.flags['v.' + v.n], seen = v.n <= s.best || s.finished; g.append(el('div', ok ? 'ok' : seen ? '' : 'no', `<i></i><span><small>${v.n > 7 ? T('Reparto finale') : T('Reparto {n}', { n: v.n })}</small><b>${ok ? T(v.room) : '???'}</b>${T(ok ? 'Trovata' : seen ? v.hint : 'Prima ci arrivi.')}</span>`)); }
      // tessera del cliente curioso: un quadratino per ogni cosa che non era sul percorso
      const kinds: [string, string, string[]][] = [['t', 'Cunicoli', TUNNELS], ['n', 'Zone fuori strada', NOOKS], ['q', 'Commissioni', QUESTS], ['m', 'Minigiochi', ['Montaggio rapido', 'Schiaccia il comodino', 'Le tre scatole', 'Bowling dei nani']]], card = el('div', 'tessera'); body.append(el('p', 'sp', `<b>${T('Tessera del cliente curioso:')}</b> ${T('{n} timbri su {t}. Cerchi dove la polvere sbuffa e dove qualcuno ha un punto interrogativo.', { n: stamps(), t: STAMPS.length })}`), card);
      for (const [c, l, names] of kinds) { const r = el('div', '', `<h4>${T(l)}</h4>`); names.forEach((nm, i) => { const id = c + '.' + (i + 1), ok = !!s.flags[id], fl = c === 'm' ? [1, 3, 6, 7][i] : i + 1; r.append(el('span', ok ? 'ok' : '', `<small>${T('Rep. {n}', { n: fl })}</small>${ok ? T(nm) : '???'}`)); }); card.append(r); }
    } else {
      const g = el('div', 'rows'); body.append(g); const row = (l: string, v: string, f: () => void, cls = '') => { const b = el('button', cls, `<b>${T(l)}</b><span>${T(v)}</span>`); tap(b, f); g.append(b); }; const sw = (l: string, k: 'mute' | 'noMusic', inv: boolean) => row(l, (inv ? !s[k] : s[k]) ? 'Attivo' : 'Spento', () => { s[k] = !s[k]; G.audio.apply(); G.audio.sfx('skip'); G.save.write(); draw(); });
      if (!title) row('Riprendi la fuga', '', close, 'go'); else row('Rivedi il prologo', '15 secondi', () => { close(); G.game.intro(true); });
      if (!title && G.game.mercy) row('Fatti portare in braccio', 'Un commesso ti porta al prossimo numeretto. Ridendo.', () => { close(); G.game.skipSection(); }, 'warn');
      { const i = LANGS.findIndex(([q]) => q === s.lang), n = LANGS[(i + 1) % LANGS.length]; row('Lingua', LANGS[i][1], () => { G.audio.sfx('skip'); if (title) { G.game.setLang(n[0]); draw(); } else { close(); G.game.setLang(n[0]); } }); }
      sw('Audio', 'mute', true); sw('Musica', 'noMusic', true); if (G.haptics.level === 'none') { row('Vibrazione', PC ? 'Con un controller collegato' : 'Non disponibile qui', () => { /* computer e iPad non hanno il motore */ }, 'info'); } else row('Vibrazione', !s.vib ? 'Spento' : G.haptics.level === 'full' ? 'Attivo' : 'Solo sui pulsanti', () => { s.vib = !s.vib; G.haptics.sync(); G.haptics.play('checkpoint'); G.audio.sfx('skip'); G.save.write(); draw(); }); row('Dettagli grafici', detail.auto ? (detail.low ? 'Automatici: ridotti' : 'Automatici: completi') : detail.low ? 'Ridotti' : 'Completi', () => { detail.next(); G.game.retune(); G.audio.sfx('skip'); draw(); }); if (SAFARI || turbo.on) row('Modalità 120 Hz', turbo.wanted ? 'Attiva' : 'Spenta', () => { G.save.write(); turbo.toggle(); }); row('Fotogrammi al secondo', String(Math.round(G.game.fps)), () => { /* solo lettura */ }, 'info'); if (PC) { const pc = PC, N = { S: 'Piccola', M: 'Normale', L: 'Grande' } as const; row('Schermo intero', pc.full() ? 'Attivo' : 'Spento', () => { pc.setFull(!pc.full()); setTimeout(draw, 250); }); row('Grandezza dell’interfaccia', N[pc.ui()], () => { pc.setUi(pc.ui() === 'S' ? 'M' : pc.ui() === 'M' ? 'L' : 'S'); G.audio.sfx('skip'); setTimeout(draw, 60); }); } else if (document.documentElement.requestFullscreen) row('Schermo intero', document.fullscreenElement ? 'Attivo' : 'Spento', () => { if (document.fullscreenElement) void document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => G.hud.say('Questo browser non permette lo schermo intero')); setTimeout(draw, 350); });
      row('Modalità sviluppatore', G.dev.on ? 'Attiva' : 'Spenta: ti colpiscono ma non muori', () => { close(); G.dev.toggle(); }, G.dev.on ? 'devon' : ''); if (G.dev.on && !title) row('Colpi in questo reparto', G.dev.summary(), () => { /* solo lettura */ }, 'info');
      if (!title) row('Menu principale', G.dev.on ? 'Resti in modalità sviluppatore' : 'I progressi sono salvati', () => { close(); G.game.toTitle(); });
    }
  };
  draw();
}
