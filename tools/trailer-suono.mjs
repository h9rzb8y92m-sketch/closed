// La colonna sonora del trailer: la suona lo stesso sintetizzatore del gioco, in anticipo e senza altoparlanti.
// Quattro pezzi sulla stessa griglia (128 al minuto): prologo, buio, il galoppo dei troll, la follia; più ogni effetto annotato durante le riprese, al suo fotogramma.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const BRANI = {
  // il furto con scasso, visto dalla parte dei mobili
  galoppo: { bpm: 128, steps: 16, gain: 1.02, lp: 6800, dlp: 7600, rev: 0.26, echo: 0.14, dust: 0.04, chords: 'Em Em G A C B7 Em B7'.split(' '), comp: [{ i: 'brass', p: 'x..x....x..x..x.', v: 0.2 }, { i: 'pluck', p: '..x..xx...x..xx.', v: 0.2 }], bass: { p: '1.1.5.1.1.1.5.5.', v: 0.27 },
    mel: [{ i: 'lead', v: 0.15, div: 2, n: `E5 - G5 E5 B5 - A5 G5  E5 - G5 E5 A5 G5 E5 D5  D5 - G5 D5 B5 - A5 G5  E5 - A5 C#6 E6 - C#6 A5  E5 - G5 C6 B5 - G5 E5  F#5 - A5 B5 D#6 - B5 A5  G5 - E5 G5 B5 G5 E5 B4  D#5 F#5 A5 B5 D#6 - F#6 -` },
      { i: 'brass', v: 0.12, div: 2, oct: -1, n: `E5 - G5 E5 B5 - A5 G5  E5 - G5 E5 A5 G5 E5 D5  D5 - G5 D5 B5 - A5 G5  E5 - A5 C#6 E6 - C#6 A5  E5 - G5 C6 B5 - G5 E5  F#5 - A5 B5 D#6 - B5 A5  G5 - E5 G5 B5 G5 E5 B4  D#5 F#5 A5 B5 D#6 - F#6 -` }],
    drums: { d_kickP: { p: 'x...x...x...x...', v: 0.42 }, d_snareA: { p: '....x.......x..x', v: 0.34 }, d_clap: { p: '....x.......x...', v: 0.2 }, d_shaker: { p: 'x.xxx.xxx.xxx.xx', v: 0.16 }, d_tamb: { p: '..x...x...x...x.', v: 0.12 } } },
  // la stessa cosa, ma senza più freni
  follia: { bpm: 128, steps: 16, tr: 3, gain: 1.12, lp: 8000, dlp: 9000, rev: 0.2, echo: 0.1, dust: 0, chords: 'Em C Em B7'.split(' '), comp: [{ i: 'brass', p: 'x.x.x.x.x.x.x.x.', v: 0.22 }, { i: 'organ', p: 'x-------x-------', v: 0.08 }], bass: { p: '1111111111111111', v: 0.22 },
    mel: [{ i: 'lead', v: 0.17, div: 1, n: `E5 G5 B5 E6 B5 G5 E5 G5 A5 G5 E5 D5 E5 G5 A5 B5  C6 B5 G5 E5 C5 E5 G5 C6 B5 A5 G5 F#5 E5 F#5 G5 A5  E5 G5 B5 E6 B5 G5 E5 G5 A5 G5 E5 D5 E5 G5 A5 B5  B5 D#6 F#6 D#6 B5 A5 F#5 D#5 F#5 A5 B5 D#6 F#6 - - -` }],
    drums: { d_kickP: { p: 'x.x.x.x.x.x.x.xx', v: 0.4 }, d_snareA: { p: '..x...x...x...x.', v: 0.34 }, d_shaker: { p: 'xxxxxxxxxxxxxxxx', v: 0.18 }, d_clap: { p: '....x.......x...', v: 0.24 } } },
  // e poi, come se niente fosse, la filodiffusione
  chiusura: { bpm: 128, steps: 16, tr: 0, gain: 1.05, lp: 5200, rev: 0.5, echo: 0.24, dust: 0.06, chords: 'Cmaj7 G7 Cmaj7 C'.split(' '), comp: [{ i: 'ep', p: 'x..x..x...x..x..', v: 0.24 }], bass: { p: '1.....5.5.....1.', v: 0.26 }, mel: [{ i: 'vibes', v: 0.28, div: 2, n: `E5 - G5 B5 - A5 G5 E5  D5 - F5 - B5 - G5 -  C6 - - - . . . .  . . . . . . . .` }], drums: { d_rim: { p: 'x..x..x...x..x..', v: 0.16 }, d_kickN: { p: 'x.....x.x.....x.', v: 0.26 }, d_shaker: { p: 'x.xxx.xxx.xxx.xx', v: 0.1 } } },
};
export async function suono(open, DIR, cut, SEC, FPS) {
  const bar = (60 / 128) * 4, ev = cut.flatMap((c) => JSON.parse(fs.readFileSync(`${DIR}/${c.n}.json`, 'utf8')).map(([f, n, v]) => [(c.a + f) / FPS, n, v * ({ checkpoint: 0.35, step: 0.6 }[n] ?? 1)])), slam = ev.find((e) => e[1] === 'slam')?.[0] ?? bar * 2.6;
  // colpi in più, sui tagli che contano
  ev.push([bar * 4, 'boom', 0.9], [bar * 4, 'slam', 0.6], [bar * 12, 'growl', 1], [bar * 12, 'boom', 1], [bar * 14, 'boom', 0.8]); ev.sort((a, b) => a[0] - b[0]);
  const PLAN = [['prologo', 0, slam, 0.03, 128 / 126, 1.1], ['buio', bar * 3 + 0.02, bar * 4 - 0.12, 0.08, 1, 1.25], ['galoppo', bar * 4, bar * 12, 0.02, 1, 0.74], ['follia', bar * 12, bar * 14, 0.02, 1, 0.74], ['chiusura', bar * 14 + (60 / 128) * 1, SEC + 0.6, 0.4, 1, 1]];
  if (process.env.SOLO === 'musica') ev.length = 0; if (process.env.SOLO === 'effetti') PLAN.length = 0;
  const { b, p } = await open({ w: 200, h: 120, log: false }); console.log(ev.length, 'effetti');
  const r = await p.evaluate(async ({ ev, PLAN, BRANI, SEC, bar }) => {
    const mod = (n) => import(performance.getEntriesByType('resource').map((e) => e.name).find((u) => u.includes('/src/core/' + n + '.ts')) ?? '/src/core/' + n + '.ts'); /* gli stessi moduli che usa il gioco, non una copia */
    const { SONGS } = await mod('songs'); Object.assign(SONGS, BRANI); const { AudioEngine } = await mod('AudioEngine'), { SAMPLES } = await mod('samples'), G = window.__G; G.game.silent = false; G.save.d.mute = false; G.save.d.noMusic = false;
    const c = new OfflineAudioContext(2, Math.floor(44100 * (SEC + 0.5)), 44100), raw = {}; for (const [k, u] of Object.entries(SAMPLES)) { try { raw[k] = await c.decodeAudioData(await (await fetch(u.startsWith('data:') ? u : 'data:audio/mpeg;base64,' + u)).arrayBuffer()); } catch { /* resta la sintesi */ } }
    for (const [n, t0, t1, fade, rush, g] of PLAN) { const e = new AudioEngine(); e.wire(c); e.buf = raw; e.offline = true; e.rush = rush; e.music(n); e.next = t0; e.sched(t1); const m = e.master.gain; m.setValueAtTime(0.9 * g, 0); m.setValueAtTime(0.9 * g, Math.max(0, t1 - fade)); m.linearRampToValueAtTime(0.0001, t1); }
    const f = new AudioEngine(); f.wire(c); f.buf = raw; f.offline = true; f.master.gain.setValueAtTime(0.95, 0); Object.defineProperty(c, 'state', { get: () => 'running' });
    // la salita prima dello schianto
    { const t = bar * 3.45, d = bar * 0.55, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = f.noiseB; s.loop = true; q.type = 'bandpass'; q.Q.value = 1.1; q.frequency.setValueAtTime(260, t); q.frequency.exponentialRampToValueAtTime(5200, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + d * 0.97); g.gain.linearRampToValueAtTime(0, t + d); s.connect(q).connect(g).connect(f.fx); s.start(t); s.stop(t + d + 0.02); }
    const by = new Map(); for (const [t, n, v] of ev) { const k = Math.max(1, Math.round((t * 44100) / 128)); if (!by.has(k)) by.set(k, []); by.get(k).push([n, v]); } for (const [k, l] of by) if ((k * 128) / 44100 < SEC + 0.3) c.suspend((k * 128) / 44100).then(() => { for (const [n, v] of l) { try { f.sfx(n, v); } catch (e) { console.warn(n, e.message); } } c.resume(); });
    const o = await c.startRendering(), L = o.getChannelData(0), R = o.getChannelData(1), x = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { x[i * 2] = L[i]; x[i * 2 + 1] = R[i]; } const u = new Uint8Array(x.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
  }, { ev, PLAN, BRANI, SEC, bar }); await b.close();
  fs.writeFileSync(`${DIR}/grezzo.f32`, Buffer.from(r, 'base64')); const inp = ['-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', `${DIR}/grezzo.f32`];
  const EQ = 'highpass=f=36,bass=g=-6:f=150:w=0.7,equalizer=f=1400:t=q:w=0.8:g=2,treble=g=5:f=3000:w=0.6'; /* il gioco suona morbido; un trailer si ascolta anche da un telefono */ const m = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats ${inp.join(' ')} -af ${EQ},loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json -f null - 2>&1`], { encoding: 'utf8' }), j = JSON.parse(m.slice(m.lastIndexOf('{'), m.lastIndexOf('}') + 1)); console.log('volume', j.input_i, 'LUFS, picco', j.input_tp);
  const gain = -14 - +j.input_i; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inp, '-af', `${EQ},volume=${gain.toFixed(2)}dB,alimiter=limit=0.87:level=false:attack=3:release=60,afade=t=out:st=${(SEC - 0.35).toFixed(2)}:d=0.35`, '-t', String(SEC), '-ar', '48000', '-c:a', 'pcm_s16le', `${DIR}/suono.wav`]);
}
