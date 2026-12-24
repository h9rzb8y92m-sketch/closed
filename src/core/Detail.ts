// Dettagli ridotti: per i dispositivi con tanti pixel e una scheda video di qualche anno fa (per esempio un iPad Pro del 2018).
// Decide da solo, in due momenti: al caricamento, misurando quanto costa un fotogramma (vedi Prep), e in partita, se i fotogrammi arrivano in ritardo (vedi Game.adapt).
// Il verdetto resta scritto sul dispositivo: il reparto dopo non riparte dal massimo per scoprire di nuovo la stessa cosa. Si può sempre scegliere a mano dal menu.
// Cambiano solo le cose che si vedono; trappole, tempi e percorsi sono identici.
import { LOOK } from '../graphics/Shape';
import { VERSION } from '../version';

export type Choice = 'auto' | 'alta' | 'bassa';
interface Memo { choice: Choice; /** versione del gioco che ha dato il verdetto: quella dopo riprova */ v: string; low: boolean; /** non regge più di 60 fotogrammi al secondo */ sixty: boolean }
const KEY = 'closed.dettagli';

class Detail {
  private m: Memo = { choice: 'auto', v: VERSION, low: false, sixty: false };
  constructor() {
    try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Memo> | null; if (o) { if (o.choice === 'alta' || o.choice === 'bassa') this.m.choice = o.choice; if (o.v === VERSION) { this.m.low = !!o.low; this.m.sixty = !!o.sixty; } } else for (const k of ['closed.save.v2', 'closed.insane.v1']) if ((JSON.parse(localStorage.getItem(k) ?? 'null') as { lowfx?: boolean } | null)?.lowfx) this.m.choice = 'bassa'; } catch { /* senza memoria si decide a ogni avvio */ }
    this.apply();
  }
  get choice() { return this.m.choice; }
  get auto() { return this.m.choice === 'auto'; }
  get low() { return this.m.choice === 'bassa' || (this.auto && this.m.low); }
  /** fotogrammi al secondo a cui è inutile puntare più in alto */ get cap() { return this.low || (this.auto && this.m.sixty) ? 60 : 360; }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.m)); } catch { /* idem */ } }
  /** Automatici → Completi → Ridotti → … Tornando su Automatici si rimisura da capo. */
  next() { const m = this.m; m.choice = m.choice === 'auto' ? 'alta' : m.choice === 'alta' ? 'bassa' : 'auto'; if (m.choice === 'auto') m.low = m.sixty = false; this.save(); this.apply(); }
  /** Il dispositivo non ce la fa con tutto acceso. */
  drop() { if (!this.auto || this.m.low) return false; this.m.low = true; this.save(); this.apply(); return true; }
  /** Regge i 60, non di più. */
  settle() { if (this.auto) { this.m.sixty = true; this.save(); } }
  /** Interruttori che agiscono subito, senza ricompilare niente: il rilievo delle texture si spegne dentro lo shader. */
  private apply() { const lo = this.low; LOOK.value.y = lo ? 0 : 1; document.body?.classList.toggle('low', lo); }
}
export const detail = new Detail();
