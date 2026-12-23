// Piccoli segreti della schermata iniziale: bussare all'insegna, e un vecchio codice che conoscono tutti.
import { G } from '../core/ctx';
import { T } from '../core/i18n';

const KNOCK: Record<number, string> = { 3: 'È chiuso.', 6: 'È ancora chiuso.', 9: 'Va bene.', 13: 'Ha molto tempo libero. Noi no: siamo mobili.', 20: 'Venti colpi. L’insegna ha chiesto un avvocato.' };
const CODE = 'uuddlrlrba'; let typed = '';
const push = (c: string) => { if (G.game?.state !== 'title' || G.game.inUI) return; typed = (typed + c).slice(-CODE.length); if (typed !== CODE) return; typed = ''; const f = G.save.d.flags; if (f['u.testa']) delete f['u.testa']; else f['u.testa'] = 1; G.save.write(); G.player.refreshLook(); G.audio.sfx('fanfare'); const h = document.querySelector('.title h2'); if (h) h.textContent = T(f['u.testa'] ? 'Testa montata al contrario: ora è più grande.' : 'Testa rimessa in garanzia.'); };
addEventListener('keydown', (e) => { const c = ({ ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', b: 'b', B: 'b', a: 'a', A: 'a' } as Record<string, string>)[e.key]; if (c) push(c); }, true);
// sul telefono: gli stessi gesti col dito, e due tocchi al posto di B e A
let x0 = 0, y0 = 0; addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; }, true); addEventListener('pointerup', (e) => { const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.hypot(dx, dy) > 45) push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'); else if (typed.endsWith('uuddlrlr')) push('b'); else if (typed.endsWith('uuddlrlrb')) push('a'); }, true);

export function titleEggs(t: HTMLElement) {
  const l = t.querySelector<HTMLElement>('.logo'), h = t.querySelector('h2'); if (!l || !h) return; const was = h.textContent; let n = 0; l.style.cursor = 'pointer';
  l.addEventListener('click', () => { n++; G.audio.unlock(); G.audio.sfx(n % 2 ? 'thud' : 'bonk', 0.5); G.haptics.play('ui'); l.classList.remove('wob'); void l.offsetWidth; l.classList.add('wob'); if (KNOCK[n]) h.textContent = T(KNOCK[n]); if (n === 9) { l.textContent = 'OPEN!'; G.audio.sfx('fanfare'); setTimeout(() => { if (!l.isConnected) return; l.textContent = 'CLOSED!'; h.textContent = T('Scherzavo.'); G.audio.sfx('laugh'); setTimeout(() => { if (h.isConnected && h.textContent === T('Scherzavo.')) h.textContent = was; }, 2600); }, 1500); } });
}
