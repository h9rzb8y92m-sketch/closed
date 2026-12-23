// "Aggiornamento disponibile": entrambi i pulsanti installano. Alla fine cambia davvero qualcosa: il numero di versione nella schermata iniziale.
import { G } from '../core/ctx';
import { T } from '../core/i18n';
import { $, el, tap } from './HUD';

export function fakeUpdate() {
  if (G.save.has('u.agg') || G.game.inUI || G.game.silent || G.game.noIntro) return; G.save.set('u.agg'); const v = el('div', 'veil', `<div class="ask upd"><h3>${T('Aggiornamento disponibile')}</h3><p>${T('CLOSED! 4.1 — I mobili ora si muovono anche quando li guarda. Corretto un errore per cui lei era ancora vivo.')}</p><i class="bar" hidden><b></b></i><small hidden></small><div></div></div>`), q = v.querySelector('.ask')!, box = q.querySelector('div')!, bar = q.querySelector<HTMLElement>('.bar')!, sm = q.querySelector('small')!; let on = false; const close = () => { v.remove(); G.game.popUI(); };
  const go = () => {
    if (on) return; on = true; box.remove(); bar.hidden = sm.hidden = false; const t0 = performance.now(), S: [number, string][] = [[0, 'Scaricamento…'], [900, 'Sostituzione del giocatore…'], [1900, 'Giocatore non trovato…'], [2700, 'Quasi fatto. Non spenga il negozio.'], [5200, 'Errore 404: dignità non trovata. Aggiornamento annullato.']]; let k = 0; G.audio.sfx('neon');
    const id = setInterval(() => { const t = performance.now() - t0; while (k < S.length && t >= S[k][0]) { sm.textContent = T(S[k][1]); G.audio.sfx(k === 4 ? 'alarm' : 'blip', 0.6); k++; } (bar.firstElementChild as HTMLElement).style.width = (t < 2700 ? (t / 2700) * 99 : t < 5200 ? 99 : 12) + '%'; if (t > 7000) { clearInterval(id); if (v.isConnected) close(); } }, 60);
  };
  box.append(tap(el('button', '', T('Installa')), go), tap(el('button', 'alt', T('Installa dopo, cioè adesso')), go)); $('ui').append(v); G.game.pushUI(() => { if (on) return; go(); }); G.audio.sfx('alert');
}
