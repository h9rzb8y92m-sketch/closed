// Schermata di caricamento: un foglio di istruzioni appeso alla saracinesca. Mentre il dispositivo prepara il reparto, sul foglio un mobile si monta da solo.
// L'ultimo passo riesce sempre male, e avanza sempre una vite.
import { G } from '../core/ctx';
import { T } from '../core/i18n';
import { el } from './HUD';

/** [disegno, da dove arriva: x, y, gradi] */
type Part = [string, number, number, number];
interface Plan { name: string; parts: Part[]; /** quale pezzo cede alla fine, e come */ oops: [number, string] }
const bx = (x: number, y: number, w: number, h: number, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`, ln = (d: string) => `<path class="l" d="${d}"/>`, ph = (d: string) => `<path d="${d}"/>`;
const PLANS: Plan[] = [
  { name: 'SEDIA SKIZZÅ', parts: [[bx(62, 92, 9, 52), -70, 20, -80], [bx(129, 92, 9, 52), 70, 20, 80], [bx(78, 96, 7, 40), -40, 50, 60], [bx(115, 96, 7, 40), 40, 50, -60], [ph('M56 80h88l6 14H50z'), 0, 60, 14], [bx(62, 18, 9, 64) + bx(129, 18, 9, 64), 0, -80, 0], [bx(58, 22, 84, 14, 4) + bx(62, 46, 76, 10, 3), 0, -70, -24]], oops: [2, 'translate(-26px, 26px) rotate(62deg)'] },
  { name: 'LIBRERIA PENDJ', parts: [[bx(48, 14, 9, 132), -90, 0, -40], [bx(143, 14, 9, 132), 90, 0, 40], [bx(48, 138, 104, 9), 0, 60, 0], [bx(48, 12, 104, 9), 0, -60, 0], [bx(57, 52, 86, 6), -100, 0, 0], [bx(57, 94, 86, 6), 100, 0, 0], [bx(64, 26, 9, 26) + bx(75, 22, 8, 30) + bx(86, 28, 10, 24) + bx(64, 72, 26, 22, 4) + bx(112, 110, 20, 28, 8), 0, -90, 20]], oops: [4, 'translate(4px, 12px) rotate(13deg)'] },
  { name: 'LAMPADA MIRÅ', parts: [[ph('M66 146h68c0-9-15-14-34-14s-34 5-34 14z'), 0, 60, 0], [bx(97, 78, 6, 56), 0, -40, 90], [bx(97, 40, 6, 42), 60, -30, -90], [`<circle cx="100" cy="42" r="11"/>`, -60, -20, 0], [ph('M80 14h40l18 38H62z'), 0, -70, 180], [ln('M56 64l-14 10M50 44H32M144 64l14 10M150 44h18'), 0, 0, 0]], oops: [4, 'translate(16px, 34px) rotate(74deg)'] },
  { name: 'TAVOLO TRABALLJ', parts: [[bx(40, 70, 9, 76), -60, 40, -70], [bx(151, 70, 9, 76), 60, 40, 70], [bx(64, 74, 7, 58), -30, 60, 40], [bx(129, 74, 7, 58), 30, 60, -40], [bx(26, 58, 148, 14, 4), 0, -70, 8], [ph('M88 58c-6-20 0-26 4-26h16c4 0 10 6 4 26z') + ln('M100 32c0-16-10-18-14-22M102 32c2-14 10-16 14-18'), 0, -80, 0]], oops: [5, 'translate(48px, 64px) rotate(98deg)'] },
  { name: 'DIVANO GNAM', parts: [[bx(40, 116, 120, 22, 5), 0, 60, 0], [bx(48, 138, 9, 10) + bx(143, 138, 9, 10), 0, 40, 0], [bx(48, 58, 104, 58, 10), 0, -70, 0], [bx(28, 82, 24, 56, 9), -80, 0, -30], [bx(148, 82, 24, 56, 9), 80, 0, 30], [bx(54, 98, 45, 22, 7) + bx(101, 98, 45, 22, 7), 0, -60, 12], [`<circle cx="84" cy="80" r="6" class="k"/><circle cx="116" cy="80" r="6" class="k"/>` + ln('M74 70l14 5M126 70l-14 5'), 0, 0, 0]], oops: [5, 'translate(0, -7px) scale(1.04, 1.22)'] },
  { name: 'LETTO RIBALTJ', parts: [[bx(30, 44, 9, 98), -60, 0, -30], [bx(161, 78, 9, 64), 60, 0, 30], [bx(38, 104, 124, 18, 4), 0, 60, 0], [bx(38, 84, 124, 22, 8), 0, -60, 0], [bx(42, 72, 34, 16, 7), -30, -60, -30], [ph('M80 84c20-9 60-9 84 0v24H80z'), 60, -50, 20]], oops: [3, 'translate(-6px, -22px) rotate(-19deg)'] },
];
const TIPS = ['Avvitiamo ciò che non doveva essere svitato.', 'Convinciamo la libreria a stare in piedi. Per ora.', 'Contiamo le viti. Ne manca una. Come sempre.', 'Insegniamo ai palloni a odiarla.', 'Lucidiamo il pavimento dove scivolerà.', 'Nascondiamo le trappole. No, non le dica niente.', 'Misuriamo il suo dispositivo. Poi misuriamo lei.', 'Il divano sta provando la parte del divano.', 'Traduciamo le istruzioni in un’altra lingua sbagliata.', 'Stiriamo i tappeti nel verso peggiore.', 'Gonfiamo i materassini. Non del tutto.', 'La Direzione consiglia di respirare. È gratis fino alle 21.'];
const SCREW = '<svg viewBox="0 0 24 30"><path d="M12 29l-3-5V12h6v12z"/><path class="l" d="M8.5 15.5l7-2M8.5 19.5l7-2M8.5 23.5l6-2"/><ellipse cx="12" cy="8" rx="10" ry="6"/><path class="l x" d="M7 8h10M12 5v6"/></svg>', N = 7;

export class Loading {
  private root: HTMLElement | null = null; private plan = PLANS[0]; private n = 0; private s = 0; private last = -1; private tipT = 0; private t0 = 0; private est = 0;
  /** Appende il foglio e aspetta che si veda. `est` = secondi previsti. */
  async open(est: number) {
    this.root?.remove(); let i = Math.floor(Math.random() * PLANS.length); if (i === this.last) i = (i + 1) % PLANS.length; this.last = i; this.plan = PLANS[i]; this.n = this.s = 0; this.t0 = performance.now(); this.est = est; const P = this.plan, sec = Math.max(1, Math.round(est));
    const r = (this.root = el('div', '', `<div class="sheet"><i class="tp"></i><i class="tp"></i><div class="fig"><em>1</em><svg viewBox="0 0 200 160">${P.parts.map(([d, x, y, a]) => `<g style="--x:${x}px;--y:${y}px;--a:${a}deg">${d}</g>`).join('')}</svg></div><div class="tx"><h3></h3><p></p><div class="sc">${`<span>${SCREW}</span>`.repeat(N)}<span class="sp">${SCREW}</span></div><small></small></div></div>`)); r.id = 'loading'; r.setAttribute('role', 'status');
    r.querySelector('h3')!.textContent = T(P.name); r.querySelector('small')!.textContent = T(sec === 1 ? 'Tempo stimato su questo dispositivo: 1 secondo. Per un adulto: tre ore.' : 'Tempo stimato su questo dispositivo: {n} secondi. Per un adulto: tre ore.', { n: sec }); this.tip(); document.getElementById('shutter')!.append(r); G.audio?.sfx('paper');
    this.tipT = window.setInterval(() => this.tip(), 1900); await new Promise<void>((q) => { const f = () => q(); requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 200); }); r.classList.add('on'); this.set(0.02); await new Promise((q) => setTimeout(q, 160));
  }
  private bag: string[] = [];
  private tip() { if (!this.bag.length) this.bag = TIPS.slice().sort(() => Math.random() - 0.5); const p = this.root?.querySelector('p'); if (!p) return; p.classList.remove('in'); p.textContent = T(this.bag.pop()!); void p.offsetWidth; p.classList.add('in'); }
  /** Avanzamento 0..1: arrivano i pezzi, poi si stringono le viti. */
  set(k: number) {
    const r = this.root; if (!r) return; const G0 = r.querySelectorAll('.fig g'), want = Math.min(G0.length, Math.ceil(k * G0.length - 0.001)); let hit = false; while (this.n < want) { G0[this.n++].classList.add('in'); hit = true; } if (hit) { r.querySelector('em')!.textContent = String(this.n); G.audio?.sfx('clack', 0.7); }
    const S = r.querySelectorAll('.sc span:not(.sp)'), w = Math.min(N, Math.floor(k * N + 0.001)); while (this.s < w) S[this.s++].classList.add('in');
  }
  /** Finito: il pezzo cede, avanza una vite, si stacca il foglio. */
  async close() {
    const r = this.root; if (!r) return; this.set(1); window.clearInterval(this.tipT); await new Promise((q) => setTimeout(q, 340)); const g = r.querySelectorAll<SVGGElement>('.fig g')[this.plan.oops[0]]; g.style.transform = this.plan.oops[1]; r.classList.add('done'); G.audio?.sfx('bonk'); r.querySelector('p')!.textContent = T('Montato. Avanza una vite: è normale, dice il manuale.'); const real = Math.max(1, Math.round((performance.now() - this.t0) / 1000)); if (real > this.est * 1.8 + 1) r.querySelector('small')!.textContent = T('Ci abbiamo messo {n} secondi. Il manuale nega.', { n: real });
    await new Promise((q) => setTimeout(q, 620)); r.classList.add('off'); this.root = null; setTimeout(() => r.remove(), 420);
  }
}
