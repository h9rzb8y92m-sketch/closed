// Lingue: il testo italiano è la chiave, gli altri dizionari lo traducono. Per aggiungerne una: un file come en.ts e una riga in DICT.
import { G } from './ctx';
import { EN } from './en';

export type Lang = 'it' | 'en';
export const LANGS: [Lang, string][] = [['it', 'Italiano'], ['en', 'English']];
const DICT: Record<Lang, Record<string, string> | null> = { it: null, en: EN };
/** testi incontrati senza traduzione: li legge il collaudo */ export const missing = new Set<string>();
/** Prima apertura: italiano per chi ha il dispositivo in italiano, inglese per tutti gli altri. */
export const guess = (): Lang => ((navigator.languages?.[0] ?? navigator.language ?? 'it').toLowerCase().startsWith('it') ? 'it' : 'en');
/** prima che il gioco esista (foglio «gira il telefono») si legge la scelta salvata */ let kept: Lang | null | undefined; const saved = () => { if (kept === undefined) try { kept = (JSON.parse(localStorage.getItem('closed.save.v2') ?? '{}').lang as Lang | undefined) ?? null; } catch { kept = null; } return kept; };
export const lang = (): Lang => G.save?.d.lang ?? saved() ?? guess();
export function T(s: string, v?: Record<string, string | number>): string {
  const d = DICT[lang()]; let r = s; if (d && s) { const q = d[s]; if (q !== undefined) r = q; else if (/[a-zà-ù]{2}/i.test(s) && !missing.has(s)) missing.add(s); }
  return v ? r.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m)) : r;
}
/** Prezzi: virgola in italiano, punto altrove. */
export const euro = (n: number) => { const a = Math.abs(n).toFixed(2), m = n < 0 ? '−' : ''; return lang() === 'it' ? `${m}${a.replace('.', ',')} €` : `${m}€${a}`; };
