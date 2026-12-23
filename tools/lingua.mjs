// Controllo traduzioni: legge i testi dal codice, dice quali non hanno la versione inglese e quali voci del dizionario non servono più.
import fs from 'node:fs'; import path from 'node:path';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const lit = (s) => { try { return Function('return ' + s)(); } catch { return null; } };
const en = fs.readFileSync('src/core/en.ts', 'utf8'), KEYS = new Set(), used = new Set(); for (const m of en.matchAll(/('(?:[^'\\\n]|\\.)*'): '/g)) KEYS.add(lit(m[1]));
const skip = /^(YXZ|"Lilita|Lilita|Fredoka|Arial|Capacitor|Haptics|HEAVY|MEDIUM|LIGHT|ORENSO|An ORENSO|CLOSED!|Piano -?\d$|Ultimo piano$|Vista$|webgl|WebGL|Escape|Enter|USCITE)|^[a-z#.\-:\d ]+$|[<>{}=;]|^[A-G]b?#?(m\d|m |m$|maj|\d| |$)|px|solid|\bcubic\b|^\.|^\(|^@|\/\/|^#include|^[A-G][#b]?\d/; const miss = [];
for (const f of walk('src').filter((q) => q.endsWith('.ts') && !/\/en\.ts|songs\.ts|i18n\.ts|Tex\.ts|Shape\.ts|icons\.ts/.test(q))) {
  const s = fs.readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of s.matchAll(/'(?:[^'\\\n]|\\.)*'/g)) { const t = lit(m[0]); if (!t || (f.endsWith('Boss.ts') && /^[A-Z][a-z]+( APP| SEG)?$/.test(t))) continue; if (KEYS.has(t)) { used.add(t); continue; } if (path.basename(f) === 'Lines.ts' && /[a-z]{4}/.test(t) && !/^[a-z]+$/.test(t) === false && t.length > 6) miss.push('Lines.ts: ' + t); if (skip.test(t) && !/\{\w+\}/.test(t)) continue; if (/[A-Za-zÀ-ÿ]{3}/.test(t) && (/[ ’!?…àèéìòùÅÄÖÜåäöü]/.test(t) || /^[A-ZÀ-Ý]/.test(t))) miss.push(`${path.basename(f)}: ${t.slice(0, 90)}`); }
}
console.log('testi senza inglese:', miss.length); console.log(miss.join('\n')); console.log('voci inutilizzate:', [...KEYS].filter((k) => !used.has(k)).map((k) => k.slice(0, 60)).join(' | '));
