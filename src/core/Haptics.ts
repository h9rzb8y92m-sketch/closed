// Vibrazione: una "partitura" per ogni disgrazia, suonata con quello che il dispositivo concede.
//  · app nativa (Capacitor): motore aptico vero, su iPhone e Android
//  · browser Android: navigator.vibrate
//  · browser iPhone: nessuna API. Fino a iOS 26.4 si può far scattare un interruttore nascosto; dalla 26.5 vale solo il tocco vero,
//    quindi i pulsanti di gioco portano sopra un interruttore invisibile e danno un colpetto quando li si preme.
import { G } from './ctx';
import { Pad } from './Pad';

/** durate in ms: vibra, pausa, vibra… */
const CUES = {
  ui: [8], jump: [10], land: [12], use: [14], pillow: [22], stun: [30, 40, 18], shove: [45], smash: [18, 24, 34], combo: [16, 40, 16, 40, 16],
  squash: [70], launch: [18, 22, 26, 20, 60], stars: [34, 18, 22, 14, 12, 12, 8], burn: [14, 22, 14, 22, 14, 22, 26], splash: [40, 30, 12, 30, 12], fall: [40, 40, 26, 50, 14, 60, 60], grab: [30, 16, 30, 16, 46],
  checkpoint: [12, 60, 14, 60, 26], item: [14, 50, 14, 50, 14, 50, 44], hat: [20, 60, 20, 60, 20, 60, 60], fake: [10, 120, 10, 60, 50], quake: [30, 30, 40, 30, 50, 30, 60], boss: [60, 40, 90], win: [40, 40, 40, 40, 40, 40, 200], sold: [9], lift: [16],
};
export type Cue = keyof typeof CUES;
interface Bridge { isNativePlatform?: () => boolean; getPlatform?: () => string; nativePromise?: (p: string, m: string, o: object) => Promise<unknown> }

export class Haptics {
  private cap = (window as unknown as { Capacitor?: Bridge }).Capacitor; private native = !!this.cap?.isNativePlatform?.() && !!this.cap.nativePromise; private api = typeof navigator.vibrate === 'function';
  /** iPhone nel browser */ iphone = /iPhone|iPod/.test(navigator.userAgent) && !this.native; private sw: HTMLLabelElement | null = null; private busy = 0; private timers: number[] = [];
  /** quanto si può vibrare qui: tutto, solo alla pressione dei pulsanti, niente */
  private base: 'full' | 'buttons' | 'none'; get level() { return this.base === 'none' && this.rumble() ? 'full' : this.base; }
  /** i controller hanno due motori: uno grave e uno acuto */
  private rumble() { return Pad.get()?.vibrationActuator ?? null; }
  constructor() {
    const v = /Version\/(\d+)\.(\d+)/.exec(navigator.userAgent), old = !!v && (+v[1] < 26 || (+v[1] === 26 && +v[2] < 5)) && (+v[1] > 17 || (+v[1] === 17 && +v[2] >= 4)); const phone = matchMedia('(pointer: coarse)').matches;
    this.base = this.native || (this.api && phone) ? 'full' : this.iphone ? (old ? 'full' : 'buttons') : 'none';
    if (this.iphone && old) { const l = document.createElement('label'), i = this.switch(); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;top:0;width:40px;height:24px;opacity:0;pointer-events:none'; l.append(i); document.body.append(l); this.sw = l; }
  }
  private switch() { const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); return i; }
  /** Sui browser iPhone copre un pulsante con un interruttore trasparente: il tocco del pollice lo fa scattare e il telefono risponde. */
  arm(e: HTMLElement) { if (!this.iphone) return; const i = this.switch(); i.className = 'tick'; i.disabled = !G.save.d.vib; e.append(i); }
  sync() { document.querySelectorAll<HTMLInputElement>('.tick').forEach((i) => { i.disabled = !G.save.d.vib; }); }
  play(c: Cue) {
    if (!G.save.d.vib || G.game.silent || this.level === 'none') return; if (this.iphone && (c === 'jump' || c === 'use')) return; // lì ci pensa già l'interruttore del pulsante
    const p = CUES[c], now = performance.now(); let tot = 0; for (const x of p) tot += x;
    // un colpetto non interrompe un colpo più importante già in corso
    if (now < this.busy && tot < 60) return; this.busy = now + tot * 0.7;
    if (this.base === 'none') { this.rumble()?.playEffect('dual-rumble', { duration: Math.max(50, tot * 1.3), strongMagnitude: tot >= 60 ? 0.85 : 0.15, weakMagnitude: tot >= 60 ? 0.6 : 0.45 }).catch(() => { /* motore assente */ }); return; }
    if (this.api && !this.native) { try { navigator.vibrate(p); } catch { /* non concesso qui */ } return; }
    for (const t of this.timers) clearTimeout(t); this.timers.length = 0; let at = 0; p.forEach((ms, i) => { if (i % 2 === 0) { const d = ms; this.timers.push(window.setTimeout(() => this.hit(d), at)); } at += ms; });
  }
  private hit(ms: number) {
    if (this.native) { const n = this.cap!.nativePromise!, o = ms >= 60 ? n('Haptics', 'vibrate', { duration: ms * 2 }) : n('Haptics', 'impact', { style: ms >= 30 ? 'HEAVY' : ms >= 16 ? 'MEDIUM' : 'LIGHT' }); o.catch(() => { /* plugin assente */ }); }
    else this.sw?.click();
  }
}
