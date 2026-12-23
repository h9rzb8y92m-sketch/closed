// Marchio ORENSO all'avvio: entra in 1,1 s, resta 2 s, esce in 1,1 s. Mentre è fermo sullo schermo il gioco si prepara dietro le quinte.
const IN = 1100, HOLD = 2000, OUT = 1100, FAST = 500, MIN = 900;

/** Il colpo dello spicchio e la risalita, sintetizzati. Dove l'audio è bloccato fino al primo tocco la sequenza resta muta. */
function stinger(ac: AudioContext, dest: AudioNode, t0: number) {
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const swell = (dur: number, v: number, f0: number, f1: number, q: number, type: BiquadFilterType, pk: number, d = 0) => { const t = t0 + d, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * pk); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05); };
  const ping = (fr: number, dur: number, v: number, d: number, slide = 0) => { const t = t0 + d, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(fr, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur * 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05); };
  const bell = (f: number, dur: number, v: number, d: number) => [[0.5, 0.4, 1.9], [1, 1, 1], [1.19, 0.55, 0.75], [1.5, 0.32, 0.6], [2, 0.45, 0.5], [2.5, 0.18, 0.34]].forEach((p) => ping(f * p[0], dur * p[2], v * p[1], d));
  const H = 1.34; swell(1.5, 0.14, 240, 4200, 1.3, 'bandpass', 0.88); swell(1.6, 0.16, 60, 150, 1.1, 'lowpass', 0.82); [[523, 0.2], [784, 0.5], [1047, 0.8], [1568, 1.05]].forEach((p) => ping(p[0], 0.85, 0.045, p[1]));
  ping(96, 0.9, 0.5, H, 38); ping(48, 0.6, 0.25, H, 30); ping(182, 0.4, 0.2, H, 95); swell(0.03, 0.09, 2800, 1200, 1.5, 'bandpass', 0.2, H); ping(3136, 0.35, 0.06, H + 0.004); ping(2349, 0.5, 0.04, H + 0.02); bell(392, 3.2, 0.08, H + 0.01); bell(587, 2.6, 0.045, H + 0.03);
}
function sound(): (() => void) | null {
  try {
    const ac = new AudioContext(), mg = ac.createGain(), cp = ac.createDynamicsCompressor(); mg.gain.value = 0.55; cp.threshold.value = -16; cp.ratio.value = 4; mg.connect(cp); cp.connect(ac.destination); const close = () => { mg.gain.linearRampToValueAtTime(0, ac.currentTime + 0.5); setTimeout(() => { void ac.close().catch(() => { /* già chiuso */ }); }, 5000); };
    if (ac.state === 'running') stinger(ac, mg, ac.currentTime + 0.05); else { let t = true; setTimeout(() => { t = false; }, 250); ac.onstatechange = () => { if (t && ac.state === 'running') { t = false; stinger(ac, mg, ac.currentTime + 0.05); } }; }
    return close;
  } catch { return null; }
}

/** Mostra il marchio; `prepare` parte quando l'animazione è ferma, così non la fa scattare. Un tocco dopo un attimo la salta. */
export async function splash(prepare: () => Promise<void>, before: () => void) {
  const e = document.getElementById('orenso')!, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); e.classList.add('in', 'go'); const t0 = performance.now(), hush = sound(); let fast = false;
  const skip = new Promise<void>((r) => { const f = () => { if (performance.now() - t0 < MIN) return; fast = true; e.removeEventListener('pointerdown', f); removeEventListener('keydown', f, true); r(); }; e.addEventListener('pointerdown', f); addEventListener('keydown', f, true); setTimeout(() => { removeEventListener('keydown', f, true); r(); }, IN + HOLD - 200); });
  await skip; await prepare(); before(); if (!fast) await wait(Math.max(0, IN + HOLD - (performance.now() - t0))); hush?.(); e.classList.toggle('fast', fast); e.classList.add('out'); setTimeout(() => e.remove(), (fast ? FAST : OUT) + 80);
}
/** Senza marchio: collaudo automatico, o chi ha appena ricaricato la pagina. */
export const noSplash = () => document.getElementById('orenso')?.remove();
