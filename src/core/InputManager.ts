// Input mobile-first: joystick flottante a sinistra, pulsanti contestuali a destra, tastiera per i test su desktop.
import { view } from './Screen';
import { clamp } from './util';

export type Btn = 'jump' | 'act' | 'use' | 'power';
const BUFFER = 0.13; // secondi: un tocco leggermente in anticipo vale comunque

export class InputManager {
  /** direzione richiesta: x = destra, z = verso la camera, modulo 0..1 */
  x = 0; z = 0;
  private buf: Record<Btn, number> = { jump: 0, act: 0, use: 0, power: 0 };
  held: Record<Btn, boolean> = { jump: false, act: false, use: false, power: false };
  private keys = new Set<string>();
  private stickId = -1; private ox = 0; private oy = 0; private sx = 0; private sy = 0;
  private stick: HTMLElement; private knob: HTMLElement;
  /** diventa true al primo tocco reale: mostra i pulsanti touch anche su portatili ibridi */
  touch = matchMedia('(pointer: coarse)').matches;
  /** l'ultimo comando è arrivato da un controller */ pad = false; /** levetta del controller */ px = 0; pz = 0;
  onAny: (() => void) | null = null;
  onKey: ((k: string) => void) | null = null;
  jumpAllowed = () => false;

  constructor(layer: HTMLElement, stick: HTMLElement) {
    this.stick = stick; this.knob = stick.firstElementChild as HTMLElement;
    layer.addEventListener('pointerdown', (e) => {
      this.onAny?.();
      if (e.pointerType === 'touch') this.touch = true;
      if (this.stickId !== -1 || (e.pointerType === 'touch' && e.clientX > view.w * 0.55)) return;
      this.stickId = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.sx = this.sy = 0;
      try { layer.setPointerCapture(e.pointerId); } catch { /* il puntatore può essere già rilasciato */ }
      this.drawStick(true);
    });
    layer.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stickId) return;
      const R = this.radius(); let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const l = Math.hypot(dx, dy);
      // se il pollice esce dal cerchio, la base lo segue: niente comandi "persi"
      if (l > R) { this.ox += dx * (1 - R / l); this.oy += dy * (1 - R / l); dx *= R / l; dy *= R / l; }
      this.sx = dx / R; this.sy = dy / R; this.drawStick(true);
    });
    const end = (e: PointerEvent) => { if (e.pointerId === this.stickId) { this.stickId = -1; this.sx = this.sy = 0; this.drawStick(false); } };
    layer.addEventListener('pointerup', end); layer.addEventListener('pointercancel', end); layer.addEventListener('lostpointercapture', end);
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase(); this.keys.add(k); this.onAny?.();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (k === ' ') this.press(this.jumpAllowed() ? 'jump' : 'use');
      else if (k === 'e' || k === 'enter') this.press('act');
      else if (k === 'f' || k === 'j' || k === 'k') this.press('use');
      else if (k === 'q') this.press('power');
      this.onKey?.(k);
    });
    addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); this.keys.delete(k); if (k === ' ') this.held.jump = false; });
    addEventListener('blur', () => this.release());
    // iPhone concede l'audio solo al rilascio del dito, Android già alla pressione: si prova in entrambi i momenti
    for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, () => this.onAny?.(), { passive: true, capture: true });
    // iOS Safari: niente zoom, scroll o menu contestuali durante la partita
    for (const ev of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(ev, (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  }
  private radius() { return clamp(Math.min(view.w, view.h) * 0.14, 42, 64); }
  private drawStick(on: boolean) {
    const R = this.radius(); this.stick.style.opacity = on ? '1' : '0';
    if (on) { this.stick.style.width = this.stick.style.height = R * 2 + 'px'; this.stick.style.transform = `translate(${this.ox - R}px,${this.oy - R}px)`; }
    this.knob.style.transform = `translate(${this.sx * R}px,${this.sy * R}px)`;
  }
  bind(el: HTMLElement, b: Btn) {
    // sui browser iPhone il tocco deve arrivare intero all'interruttore invisibile che fa vibrare: niente preventDefault né cattura
    el.addEventListener('pointerdown', (e) => { const tick = (e.target as HTMLElement).classList.contains('tick'); e.stopPropagation(); if (!tick) e.preventDefault(); this.onAny?.(); this.press(b); this.held[b] = true; el.classList.add('on'); if (!tick) try { el.setPointerCapture(e.pointerId); } catch { /* idem */ } });
    const up = () => { this.held[b] = false; el.classList.remove('on'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  }
  press(b: Btn) { this.buf[b] = BUFFER; if (b === 'jump') this.held.jump = true; }
  /** Consuma una pressione recente. */
  take(b: Btn) { if (this.buf[b] > 0) { this.buf[b] = 0; return true; } return false; }
  release() { this.keys.clear(); this.stickId = -1; this.sx = this.sy = 0; this.drawStick(false); this.held = { jump: false, act: false, use: false, power: false }; this.buf = { jump: 0, act: 0, use: 0, power: 0 }; }
  update(dt: number) {
    for (const b of Object.keys(this.buf) as Btn[]) this.buf[b] = Math.max(0, this.buf[b] - dt);
    const K = this.keys; let x = this.sx, z = this.sy;
    const m = Math.hypot(x, z);
    if (m > 0) { const DEAD = 0.14, k = clamp((m - DEAD) / (0.86 - DEAD), 0, 1) / m; x *= k; z *= k; }
    const kx = +(K.has('d') || K.has('arrowright')) - +(K.has('a') || K.has('arrowleft')), kz = +(K.has('s') || K.has('arrowdown')) - +(K.has('w') || K.has('arrowup'));
    if (kx || kz) { const l = Math.hypot(kx, kz); x = kx / l; z = kz / l; } else if (this.px || this.pz) { x = this.px; z = this.pz; }
    if (K.has('shift') && !m) { x *= 0.4; z *= 0.4; } if (this.mirror) { x = -x; z = -z; } this.x = x; this.z = z;
  }
  /** comandi in manutenzione (vedi Insane) */ mirror = false;
}
