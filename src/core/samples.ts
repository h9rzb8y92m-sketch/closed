// Campioni audio (dai KIT di Lorenzo, vedi CREDITI_AUDIO.md) incorporati nel bundle: funzionano anche offline.
// Stanno tutti in un solo file; per aggiungerne o cambiarli: node tools/campioni.mjs estrai | unisci
import pack from '../assets/campioni.json?raw';
export const SAMPLES: Record<string, string> = {};
for (const [f, d] of Object.entries(JSON.parse(pack) as Record<string, string>)) SAMPLES[f.replace(/\.\w+$/, '')] = `data:audio/${f.endsWith('wav') ? 'wav' : 'mpeg'};base64,${d}`;
/** data URI -> ArrayBuffer senza fetch: alcune pagine incorporate bloccano la rete. */
export function decodeURI64(u: string) {
  const b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
}
