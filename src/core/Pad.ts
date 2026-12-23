// Controller (Xbox, PlayStation e simili) e frecce nei menu. Vale ovunque ci sia un browser che li vede, non solo nella versione per Windows.
import { G } from './ctx';
import type { Btn } from './InputManager';
import { clamp } from './util';

type Way = 'left' | 'right' | 'up' | 'down';
const DEAD = 0.2;

export class Pad {
  private was: boolean[] = []; private rep = 0; private way: Way | null = null;
  constructor() {
    addEventListener('keydown', (e) => { const w = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as Record<string, Way>)[e.key]; if (!w && e.key !== 'Enter') { if (e.key.length === 1) G.input.pad = false; return; } G.input.pad = false; const box = this.box(); if (!box) return; if (w) { this.move(box, w); e.preventDefault(); } });
    addEventListener('pointerdown', () => { G.input.pad = false; }, true);
  }
  /** il primo controller collegato, se c'è */
  static get(): Gamepad | null { try { for (const p of navigator.getGamepads?.() ?? []) if (p?.connected && p.buttons.length > 9) return p; } catch { /* vietato in questa pagina */ } return null; }
  /** il riquadro in cui ci si muove adesso: l'ultimo aperto, se no la schermata iniziale */
  private box(): HTMLElement | null { const v = document.querySelectorAll<HTMLElement>(`#ui .veil`), t = document.querySelector<HTMLElement>('.cine, #ui .title'); return v.length ? v[v.length - 1] : G.game.inUI && !document.getElementById('dialog')!.hidden ? null : t; }
  private list(b: HTMLElement) { return [...b.querySelectorAll<HTMLButtonElement>('button')].filter((e) => !e.disabled && e.offsetParent !== null && e.getBoundingClientRect().width > 0); }
  private move(b: HTMLElement, w: Way) {
    const L = this.list(b); if (!L.length) return; const a = document.activeElement as HTMLElement | null; if (!a || !L.includes(a as HTMLButtonElement)) { this.focus(L.find((e) => !e.closest('.tabs, .langs')) ?? L[0]); return; }
    const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best: HTMLElement | null = null, bs = 1e9;
    for (const e of L) { if (e === a) continue; const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, hor = w === 'left' || w === 'right', m = w === 'left' ? -dx : w === 'right' ? dx : w === 'up' ? -dy : dy; if (m < 6) continue; const gap = hor ? Math.max(0, Math.max(q.top - r.bottom, r.top - q.bottom)) : Math.max(0, Math.max(q.left - r.right, r.left - q.right)); if (hor && gap > 0) continue; const s = m + gap * 3 + Math.abs(hor ? dy : dx) * 0.3; if (s < bs) { bs = s; best = e; } }
    if (best) this.focus(best);
  }
  private focus(e: HTMLElement) { document.documentElement.classList.add('nav'); e.focus({ focusVisible: true } as FocusOptions); e.scrollIntoView({ block: 'nearest' }); G.audio.sfx('step', 0.6); }
  poll(dt: number) {
    const p = Pad.get(), I = G.input; if (!p) { I.px = I.pz = 0; this.was.length = 0; return; }
    const d = (i: number) => p.buttons[i]?.pressed ?? false, B = p.buttons.map((b) => b.pressed), hit = (i: number) => B[i] && !this.was[i]; let x = p.axes[0] ?? 0, z = p.axes[1] ?? 0; const m = Math.hypot(x, z); if (m > DEAD) { const k = clamp((m - DEAD) / (0.92 - DEAD), 0, 1) / m; x *= k; z *= k; } else x = z = 0; const hx = +d(15) - +d(14), hz = +d(13) - +d(12); if (hx || hz) { const l = Math.hypot(hx, hz); x = hx / l; z = hz / l; }
    if (x || z || B.some((q, i) => q && !this.was[i])) { I.pad = true; I.onAny?.(); }
    const box = this.box(), dlg = !document.getElementById('dialog')!.hidden, menu = G.game.inUI || G.game.state !== 'play' || !!document.querySelector('.cine');
    if (menu) {
      I.px = I.pz = 0; const w: Way | null = Math.abs(x) > 0.5 || Math.abs(z) > 0.5 ? (Math.abs(x) > Math.abs(z) ? (x > 0 ? 'right' : 'left') : z > 0 ? 'down' : 'up') : null; if (w !== this.way) { this.way = w; this.rep = 0; } if (w && box && (this.rep -= dt) <= 0) { this.rep = this.rep < -0.5 ? 0.14 : 0.24; this.move(box, w); }
      if (hit(0)) { if (dlg) I.onKey?.('e'); else if (box) { const a = document.activeElement as HTMLElement, L = this.list(box); if (L.includes(a as HTMLButtonElement)) a.click(); else if (L.length) this.focus(L.find((e) => !e.closest('.tabs, .langs')) ?? L[0]); } }
      if (hit(1) || hit(9)) I.onKey?.('escape');
    } else {
      I.px = x; I.pz = z; const map: [number, Btn][] = [[0, G.input.jumpAllowed() ? 'jump' : 'use'], [2, 'use'], [5, 'use'], [7, 'use'], [3, 'act'], [1, 'power']]; for (const [i, b] of map) if (hit(i)) I.press(b); if (!B[0] && this.was[0]) I.held.jump = false;
      if (hit(3)) G.regia.nudge(); if (hit(9)) I.onKey?.('escape'); if (hit(8)) G.hud.quit();
    }
    this.was = B;
  }
}
