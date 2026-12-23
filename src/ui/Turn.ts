// Invito a girare il telefono: il gioco è pensato solo in orizzontale, quindi in verticale si ferma tutto e compare il foglio di istruzioni più corto del catalogo.
import { onTurn, sideways, view } from '../core/Screen';
import { T } from '../core/i18n';
import { G } from '../core/ctx';

const TABLET = Math.min(screen.width, screen.height) >= 600;
const art = () => { const w = TABLET ? 74 : 52, h = 104, x = -w / 2, y = -h / 2; return `<svg viewBox="-100 -80 200 160" aria-hidden="true"><path class="arc" d="M-66 -34A74 74 0 0 1 -8 -73M-8 -73l-13 -5M-8 -73l-10 10"/><path class="arc" d="M66 34A74 74 0 0 1 8 73M8 73l13 5M8 73l10 -10"/><g class="tel"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/><rect x="${x + 5}" y="${y + 9}" width="${w - 10}" height="${h - 18}" rx="3"/><g class="omo"><circle cy="-9" r="7.5"/><path d="M0 -1V9M0 9L-6 18M0 9L6 18M0 2L-9 -3M0 2L9 -3"/><path d="M-5 -10H-1M1 -10H5"/></g></g></svg>`; };
let root: HTMLElement | null = null;
function show() {
  root?.remove(); const r = (root = document.createElement('div')), side = sideways(); r.id = 'turn'; r.setAttribute('role', 'alertdialog');
  r.innerHTML = `<div class="sheet"><i class="tp"></i><i class="tp"></i><div class="fig"><em>1</em>${art()}</div><h3></h3><p></p><small></small></div>`; const t = (q: string, s: string) => { r.querySelector(q)!.textContent = s; };
  t('h3', TABLET ? T('TABLET GIRÅ') : T('TELEFONO GIRÅ')); t('p', side ? T('Allargare la finestra finché non è più larga che alta. Nessuna brugola richiesta.') : T('Passo 1 di 1: ruotare il prodotto di 90°. Nessuna brugola richiesta.')); t('small', side ? '' : T('Il negozio è più largo che alto. Non gira? Tolga il blocco rotazione.'));
  document.body.append(r);
}
/** Aspetta che il dispositivo sia in orizzontale. */
export const upright = () => new Promise<void>((ok) => { if (!view.turned) return ok(); let done = false; onTurn((on) => { if (!on && !done) { done = true; ok(); } }); });
export function watchTurn() {
  if (view.turned) show();
  onTurn((on) => {
    if (on) show(); else { const r = root; root = null; r?.classList.add('off'); setTimeout(() => r?.remove(), 380); }
    if (G.game) G.game.turned(on);
  });
}
