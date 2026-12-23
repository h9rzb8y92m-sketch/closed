import { guess, type Lang } from './i18n';
// Salvataggio locale: progressi, morti, cappelli, abilità. Se localStorage non è disponibile si gioca comunque.
export interface SaveData {
  v: 2; deaths: number; time: number; floor: number; flag: number; best: number;
  hats: string[]; hat: string; skills: string[]; tool: boolean;
  flags: Record<string, 1>; killers: Record<string, number>;
  lang: Lang; mute: boolean; noMusic: boolean; vib: boolean; lowfx: boolean; finished: boolean; carried: number; started: boolean; /** quando si è incontrato Gnuffo e quando ci ha lasciati */ gn: [number, number];
}
const KEY = 'closed.save.v2', OLD = 'closed.save.v1';
const fresh = (): SaveData => ({
  v: 2, deaths: 0, time: 0, floor: 1, flag: 0, best: 1, hats: [], hat: '', skills: ['salto'], tool: false,
  flags: {}, killers: {}, lang: guess(), mute: false, noMusic: false, vib: true, lowfx: false, finished: false, carried: 0, started: false, gn: [0, 0],
});

export class SaveManager {
  d: SaveData = fresh(); /** la modalità sviluppatore non tocca il salvataggio vero */ frozen = false;
  constructor() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const o = JSON.parse(raw); if (o && o.v === 2) this.d = { ...fresh(), ...o }; }
      // i reparti della 1.x non esistono più: dalla vecchia partita si tengono solo le preferenze
      else { const o = JSON.parse(localStorage.getItem(OLD) ?? 'null'); if (o) for (const k of ['mute', 'noMusic', 'vib', 'lowfx'] as const) if (typeof o[k] === 'boolean') this.d[k] = o[k]; }
    } catch { /* archiviazione non disponibile: partita solo in memoria */ }
  }
  write() { if (this.frozen) return; try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* idem */ } }
  /** Nuova partita: azzera tutto tranne le preferenze di sistema. */
  reset() { const { lang, mute, noMusic, vib, lowfx } = this.d; this.d = { ...fresh(), lang, mute, noMusic, vib, lowfx }; this.write(); }
  has(flag: string) { return !!this.d.flags[flag]; }
  set(flag: string) { this.d.flags[flag] = 1; this.write(); }
  /** Dimentica gli attrezzi raccolti in un reparto quando lo si rigioca dalla selezione. */
  clearFloor(n: number) { for (const k of Object.keys(this.d.flags)) if (k.startsWith(n + '.')) delete this.d.flags[k]; }
  skill(id: string) { return this.d.skills.includes(id); }
  hasHat(id: string) { return this.d.hats.includes(id); }
}
