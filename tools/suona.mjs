// Registra la colonna sonora senza ascoltarla: node tools/suona.mjs <cartella> <secondi> [brani] → un WAV per brano, più volume e brillantezza.
import { open } from './lib.mjs'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [dir = '/tmp/musica', sec = '24', list = ''] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true }); const { b, p } = await open({ w: 200, h: 120, log: false });
const names = list ? list.split(',') : await p.evaluate(async () => Object.keys((await import('/src/core/songs.ts')).SONGS));
for (const n of names) {
  const r = await p.evaluate(async ([n, sec]) => {
    const buf = await (await import('/src/core/AudioEngine.ts')).AudioEngine.bounce(n, sec);
    const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, o = new Int16Array(L.length * 2); let pk = 0; for (let i = 0; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { d: btoa(s), pk };
  }, [n, +sec]);
  const d = Buffer.from(r.d, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(`${dir}/${n}.wav`, Buffer.concat([h, d]));
  let lu = ''; try { execFileSync('ffmpeg', ['-hide_banner', '-nostats', '-i', `${dir}/${n}.wav`, '-af', 'ebur128', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] }); } catch { /* solo il testo */ } console.log(n.padEnd(9), 'picco', r.pk.toFixed(2), lu);
}
await b.close();
