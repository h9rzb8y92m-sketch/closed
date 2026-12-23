// Motore audio: musica sintetizzata in tempo reale (Web Audio) + effetti misti sintesi/campioni.
import { view } from './Screen';
import { G } from './ctx';
import { SAMPLES, decodeURI64 } from './samples';
import { SONGS, Song, Inst } from './songs';

const SEMI: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const midi = (n: string) => { const m = /^([A-G][#b]?)(\d)$/.exec(n)!; return SEMI[m[1]] + (+m[2] + 1) * 12; };
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const QUAL: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10] };
const chord = (c: string) => { const m = /^([A-G][#b]?)(.*)$/.exec(c)!; return { r: SEMI[m[1]], q: QUAL[m[2]] ?? QUAL[''] }; };
interface Ev { s: number; d: number; m: number }
interface Track { i: Inst; v: number; ev: Map<number, Ev>; alt: number }
interface Comp { song: Song; len: number; tracks: Track[]; name: string }

export class AudioEngine {
  ctx: AudioContext | null = null; private master!: GainNode; private mus!: GainNode; private musLP!: BiquadFilterNode; private fx!: GainNode; private rev!: ConvolverNode; private revMus!: GainNode;
  private buf: Record<string, AudioBuffer> = {}; private noiseB!: AudioBuffer; private cur: Comp | null = null; private pend: string | null = null; private theme = ''; private step = 0; private next = 0; private last: Record<string, number> = {}; private ambT: number[] = []; private loopN = 0; private lastM: Record<string, number> = {};

  // bus della musica: melodia, accordi (respirano con la cassa), basso, batteria, nastro
  private mel!: GainNode; private pads!: StereoPannerNode[]; private pad!: GainNode; private low!: GainNode; private drm!: GainNode; private drmLP!: BiquadFilterNode; private echo!: GainNode; private echoT!: DelayNode; private echoFb!: GainNode; private dust!: GainNode; private lfoV!: OscillatorNode; private trem!: GainNode;

  /** Sblocco al primo tocco (obbligatorio su iOS e Android). */
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return;
    let c: AudioContext; try { c = new AC({ latencyHint: 'interactive' }); } catch { return; } void c.resume(); this.wire(c);
    // piccolo buffer muto: alcuni iPhone lo richiedono per attivare l'uscita
    const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start();
    for (const [k, u] of Object.entries(SAMPLES)) { try { c.decodeAudioData(decodeURI64(u), (b) => { this.buf[k] = b; }, () => { /* campione non leggibile: resta la versione sintetica */ }); } catch { /* idem */ } }
    this.apply(); window.setInterval(() => this.sched(), 40); if (this.pend) { const p = this.pend; this.pend = null; this.music(p); }
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden || view.turned) void this.ctx.suspend(); else void this.ctx.resume(); });
  }
  /** I filtri si ricalcolano una volta per blocco e non a ogni campione: stesso suono, metà fatica per il telefono. */
  private calm(b: BiquadFilterNode) { try { b.frequency.automationRate = b.Q.automationRate = b.gain.automationRate = b.detune.automationRate = 'k-rate'; } catch { /* browser più vecchi */ } return b; }
  /** Riverbero sintetico: `dark` toglie gli acuti alla coda, `pre` la stacca dal suono. */
  private space(c: AudioContext, sec: number, pow: number, dark: number, pre: number) {
    const R = c.sampleRate, P = Math.floor(pre * R), L = Math.floor(sec * R), ir = c.createBuffer(2, P + L, R); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const q = i / L, a = dark ? Math.max(0.05, dark * (1 - q * 0.8)) : 1; y += ((Math.random() * 2 - 1) - y) * a; d[P + i] = (y / Math.sqrt(a / (2 - a))) * (1 - q) ** pow * (dark ? Math.min(1, i / (R * 0.012)) : 1); } } const v = c.createConvolver(); v.buffer = ir; return v;
  }
  /** Collega tutto. Gli effetti passano diretti; la musica attraversa un nastro caldo: acuti smussati, saturazione leggera, chorus, eco e una stanza lunga e scura. */
  private wire(c: AudioContext) {
    this.ctx = c; const N = (v: number, out?: AudioNode) => { const g = c.createGain(); g.gain.value = v; if (out) g.connect(out); return g; }, F = (type: BiquadFilterType, f: number, q = 0.7, db = 0) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; this.calm(b); return b; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; this.master = N(0.9); this.master.connect(comp).connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noiseB = nb;
    this.fx = N(1, this.master); this.rev = this.space(c, 1.7, 2.7, 0, 0); this.rev.connect(N(0.34, this.master));
    // volume della musica, poi mandata al riverbero lungo
    this.mus = N(0, this.master); this.revMus = N(0); const hall = this.space(c, 2.9, 2, 0.32, 0.028), cut = F('highpass', 240); this.mus.connect(this.revMus).connect(cut).connect(hall).connect(N(0.42, this.master));
    // nastro: scaffale sugli acuti → passa basso del brano → saturazione dolce → oscillazione lenta + chorus stereo
    const tape = N(1), shelf = F('highshelf', 3200, 0.7, -5), warm = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 1.5) / 1.5; } warm.curve = cv; this.musLP = F('lowpass', 6000, 0.5); tape.connect(shelf).connect(this.musLP).connect(warm);
    const lfo = (f: number, amt: number, p: AudioParam) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(N(amt)).connect(p); o.start(); }, dl = (t: number) => { const d = c.createDelay(0.06); d.delayTime.value = t; return d; };
    const wow = dl(0.006); lfo(0.55, 0.00032, wow.delayTime); lfo(4.3, 0.000022, wow.delayTime); warm.connect(wow).connect(N(0.8, this.mus)); const mg = c.createChannelMerger(2); for (const [k, t, f, a] of [[0, 0.0095, 0.31, 0.0021], [1, 0.0128, 0.27, 0.0025]] as const) { const d = dl(t); lfo(f, a, d.delayTime); warm.connect(d); d.connect(mg, 0, k); } mg.connect(N(0.42, this.mus));
    this.mel = N(1, tape); this.pad = N(1, tape); this.pads = [-0.42, 0.12, 0.42, -0.12].map((v) => { const p = c.createStereoPanner(); p.pan.value = v; p.connect(this.pad); return p; }); this.low = N(0.74, this.mus); this.drmLP = F('lowpass', 5200, 0.4); this.drm = N(1); this.drm.connect(this.drmLP).connect(this.mus);
    // un solo vibrato e un solo tremolo per tutti: gli strumenti li prendono in prestito
    this.lfoV = c.createOscillator(); this.lfoV.frequency.value = 4.8; this.lfoV.start(); this.trem = N(0.86, this.mel); lfo(4.4, 0.14, this.trem.gain);
    // eco in ottavi puntati, sempre più scura a ogni giro
    this.echo = N(0); this.echoT = c.createDelay(1.5); this.echoT.delayTime.value = 0.4; const eLP = F('lowpass', 1700, 0.5), eHP = F('highpass', 260); this.echoFb = N(0.36); this.mel.connect(this.echo).connect(this.echoT).connect(eLP).connect(eHP); eHP.connect(this.echoFb).connect(this.echoT); eHP.connect(N(1, this.mus));
    // polvere sul disco: fruscio e qualche scricchiolio, appena percettibili
    const db = c.createBuffer(2, c.sampleRate * 7, c.sampleRate); for (let k = 0; k < 2; k++) { const d = db.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { y += ((Math.random() * 2 - 1) - y) * 0.22; d[i] = y * 0.16; } for (let q = 0; q < 26; q++) { const a = (Math.random() * (d.length - 400)) | 0, v = (0.15 + Math.random() ** 3) * (Math.random() < 0.5 ? -1 : 1); for (let i = 0; i < 60; i++) d[a + i] += v * Math.exp(-i / 7) * Math.cos(i * 0.9); } } const ds = c.createBufferSource(); ds.buffer = db; ds.loop = true; this.dust = N(0, this.mus); ds.connect(this.dust); ds.start();
  }
  /** Registra un brano senza farlo suonare: serve a tools/suona.mjs per misurare i livelli e fare le anteprime. */
  static async bounce(name: string, sec: number, gain = 1) {
    const c = new OfflineAudioContext(2, Math.floor(44100 * sec), 44100) as unknown as AudioContext, e = new AudioEngine(); e.wire(c); for (const k of new Set(Object.keys(SONGS[name].drums))) { const b = await c.decodeAudioData(decodeURI64(SAMPLES[k])).catch(() => null); if (b) e.buf[k] = b; } e.offline = true; e.master.gain.value = 0.9 * gain; e.music(name); e.sched(sec); return (c as unknown as OfflineAudioContext).startRendering();
  }
  private offline = false; /** la musica corre: 1 = passo giusto */ rush = 1;
  apply() { if (!this.ctx) return; const s = G.save.d, t = this.ctx.currentTime; this.master.gain.setTargetAtTime(s.mute ? 0 : 0.9, t, 0.02); this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(s.noMusic ? 0 : (this.cur?.song.gain ?? 1) * 0.62, t, 0.05); }

  // ───────────── musica ─────────────
  setTheme(n: string) { this.theme = n; this.music(n); }
  resumeTheme() { this.music(this.theme); }
  get playing() { return this.cur?.name ?? null; }
  music(n: string | null) {
    if (!this.ctx) { this.pend = n; return; } if (n && this.cur?.name === n) return; const t = this.ctx.currentTime;
    this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(0, t, 0.06); if (!n || !SONGS[n]) { this.cur = null; return; }
    const S = SONGS[n], tracks: Track[] = S.mel.map((m) => { const ev = new Map<number, Ev>(); let i = 0, lastE: Ev | null = null; for (const k of m.n.split(/\s+/)) { if (!k) continue; if (k === '-') { if (lastE) lastE.d += m.div; } else if (k === '.') lastE = null; else { lastE = { s: i * m.div, d: m.div, m: midi(k) + 12 * (m.oct ?? 0) + (S.tr ?? 0) }; ev.set(lastE.s, lastE); } i++; } return { i: m.i, v: m.v, ev, alt: m.alt ?? 1 }; });
    this.cur = { song: S, len: S.chords.length * S.steps, tracks, name: n }; this.step = 0; this.loopN = 0; this.next = t + 0.28; this.ambT = (S.amb ?? []).map((a) => t + a[2] * (0.4 + Math.random() * 0.6)); this.musLP.frequency.setValueAtTime(S.lp ?? 6000, t + 0.25); this.drmLP.frequency.setValueAtTime(S.dlp ?? 5200, t + 0.25); this.revMus.gain.setTargetAtTime(S.rev ?? 0.2, t + 0.25, 0.05);
    // l'eco del brano di prima si spegne, poi prende il tempo di quello nuovo
    this.echoFb.gain.cancelScheduledValues(t); this.echoFb.gain.setTargetAtTime(0, t, 0.02); this.echoFb.gain.setTargetAtTime(0.36, t + 0.3, 0.02); this.echo.gain.cancelScheduledValues(t); this.echo.gain.setTargetAtTime(0, t, 0.02); this.echo.gain.setTargetAtTime(S.echo ?? 0.16, t + 0.3, 0.02); this.echoT.delayTime.setValueAtTime(Math.min(1.4, (60 / S.bpm) * 0.75), t + 0.24); this.dust.gain.setTargetAtTime(S.dust ?? 0.05, t + 0.25, 0.3); if (this.offline || !G.save.d.noMusic) this.mus.gain.setTargetAtTime(S.gain * 0.62, t + 0.26, 0.05);
  }
  /** Ovatta la musica (morte, menu) per un istante. */
  duck(sec = 0.35, k = 0.35) { if (!this.ctx || !this.cur || G.save.d.noMusic) return; const t = this.ctx.currentTime, g = this.cur.song.gain * 0.62; this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(g * k, t, 0.015); this.mus.gain.setTargetAtTime(g, t + sec, 0.12); }
  private sched(until = 0) {
    const c = this.ctx, q = this.cur; if (!c || !q || (!until && c.state !== 'running')) return; const S = q.song, d16 = 60 / (S.bpm * this.rush) / 4, R = (a: number) => (Math.random() * 2 - 1) * a; if (!until && this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    while (this.next < (until || c.currentTime + 0.16)) {
      const st = this.step, i = st % q.len, bar = Math.floor(i / S.steps), k = i % S.steps, t = this.next + (S.swing && k % 4 === 2 ? S.swing * d16 * 2 : 0), ch = chord(S.chords[bar]), tr = S.tr ?? 0;
      // batteria morbida: colpi mai identici, rullante appena in ritardo, la cassa fa respirare gli accordi
      for (const [n, d] of Object.entries(S.drums)) if (d.p[st % d.p.length] === 'x') { const kick = n.startsWith('d_kick'), late = /snare|clap|snap|rim/.test(n) ? 0.009 : 0; this.smp(n, d.v * (k % 4 === 0 ? 1 : 0.74) * (1 + R(0.12)), 1 + R(0.012), t + late + Math.abs(R(0.005)), this.drm); if (kick) { const p = this.pad.gain; p.setTargetAtTime(0.66, t, 0.012); p.setTargetAtTime(1, t + 0.08, 0.14); } }
      if (S.bass) { const b = S.bass.p[k]; if (b === '1' || b === '5') { let m = 36 + ch.r + tr + (b === '5' ? 7 : 0); if (m > 46) m -= 12; this.note(S.bass.i ?? 'bass', m + 0, t + 0.004, d16 * 1.9, S.bass.v, S.wob, this.low); } }
      // gli accordi si aprono come una mano che scivola sulle corde
      for (const p of S.comp ?? []) if (p.p[k] === 'x') { let e = 1; while (p.p[k + e] === '-') e++; const lz = e > 1 ? 0 : 0.011; ch.q.forEach((v, w) => { let m = 60 + ch.r + v + tr + 12 * (p.oct ?? 0); if (m > 72 + 12 * (p.oct ?? 0)) m -= 12; this.note(p.i, m, t + w * lz + Math.abs(R(0.004)), d16 * (e > 1 ? e : 1.9), (p.v / Math.sqrt(ch.q.length)) * (1 + R(0.1)), S.wob, this.pads[w % 4]); }); }
      for (const T of q.tracks) { if (T.alt > 1 && this.loopN % T.alt === 0) continue; const e = T.ev.get(i); if (e) this.note(T.i, e.m, t + Math.abs(R(0.006)), e.d * d16 * 0.97, T.v * (k % 4 === 0 ? 1 : 0.88) * (1 + R(0.07)), S.wob, this.mel); }
      this.step++; this.next += d16; if (this.step % q.len === 0) this.loopN++;
    }
    if (!until) (S.amb ?? []).forEach((a, i) => { if (c.currentTime > this.ambT[i]) { this.ambT[i] = c.currentTime + a[2] * (0.7 + Math.random() * 0.9); this.smp(a[0], a[1], 0.85 + Math.random() * 0.25, c.currentTime, this.rev, 0.6); } });
  }
  private osc(type: OscillatorType, f: number, t: number, d: number, out: AudioNode, det = 0) { const o = this.ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(out); o.start(t); o.stop(t + d); return o; }
  private env(t: number, a: number, v: number, d: number, r: number, out: AudioNode) { const g = this.ctx!.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, d)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, d) + r); g.connect(out); return g; }
  private dec(t: number, v: number, d: number, out: AudioNode, a = 0.003) { const g = this.ctx!.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(out); return g; }
  private lp(f: number, q: number, out: AudioNode) { const b = this.calm(this.ctx!.createBiquadFilter()); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; }
  /** vibrato che entra tardi, come chi canta sottovoce */
  private vib(o: OscillatorNode, f: number, amt: number, t: number, at = 0.18) { const g = this.ctx!.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(f * amt, t + at + 0.25); this.lfoV.connect(g); g.connect(o.frequency); o.onended = () => { try { this.lfoV.disconnect(g); } catch { /* già scollegato */ } }; }
  /** un filo d'aria */
  private air(f: number, v: number, t: number, d: number, M: AudioNode) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), e = this.env(t, 0.05, v, d, 0.12, M); s.buffer = this.noiseB; s.loop = true; this.calm(b); b.type = 'bandpass'; b.frequency.value = Math.min(5200, f * 2); b.Q.value = 1.6; s.connect(b).connect(e); s.start(t, Math.random()); s.stop(t + d + 0.2); }
  private note(i: Inst, m: number, t: number, d: number, v: number, wob = 0, M: AudioNode = this.mel) {
    const f = hz(m) * (wob ? 2 ** ((Math.sin(t * 1.7) * wob + (Math.random() - 0.5) * wob * 0.5) / 1200) : 1), c = this.ctx!; t = Math.max(t, c.currentTime);
    switch (i) {
      // vibrafono con il motore acceso: mazzuola di lana, coda lunga, tremolo lento
      case 'vibes': { const L = Math.max(1.1, d * 2.2), tr = M === this.mel ? this.trem : M; this.osc('sine', f, t, L, this.dec(t, v, L, tr, 0.009)); this.osc('sine', f * 4, t, 0.2, this.dec(t, v * 0.09, 0.18, tr, 0.006)); break; }
      // piano elettrico: due voci appena scordate, poco morso, campanellino in fondo
      case 'ep': { const L = Math.max(0.8, d * 2.2), e = this.dec(t, v, L, M, 0.008), mg = c.createGain(), g = c.createGain(); g.gain.value = 0.56; g.connect(e); mg.gain.setValueAtTime(f * 0.62, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.45); this.osc('sine', f, t, L, mg); for (const q of [-3.5, 3.5]) mg.connect(this.osc('sine', f, t, L, g, q).frequency); break; }
      case 'flute': { const e = this.env(t, 0.09, v, d, 0.2, M), o = this.osc('sine', f, t, d + 0.45, e), h = c.createGain(); h.gain.value = 0.16; h.connect(e); this.osc('triangle', f * 2, t, d + 0.45, h); this.vib(o, f, 0.006, t); this.air(f, v * 0.22, t, d, M); break; }
      // steel drum suonato piano
      case 'steel': { const L = Math.max(0.8, d * 1.9); this.osc('sine', f, t, L, this.dec(t, v, L, M, 0.006)); this.osc('sine', f * 2.003, t, 0.55, this.dec(t, v * 0.26, 0.5, M, 0.006)); this.osc('sine', f * 3.01, t, 0.16, this.dec(t, v * 0.05, 0.14, M, 0.004)); break; }
      // basso rotondo: quasi tutto fondamentale
      case 'bass': { const e = this.env(t, 0.014, v * 1.05, d * 0.86, 0.16, M), l = this.lp(330, 0.5, e); this.osc('triangle', f, t, d + 0.25, l); this.osc('sine', f, t, d + 0.25, e); break; }
      case 'organ': { const e = this.env(t, 0.045, v, d * 0.9, 0.16, M); for (const [k, g, q] of [[1, 1, -2], [2, 0.42, 2], [3, 0.12, 0]]) { const n = c.createGain(); n.gain.value = g; n.connect(e); this.osc('sine', f * k, t, d + 0.25, n, q); } break; }
      // fisarmonica dall'altra parte della piazza
      case 'accordion': { const e = this.env(t, 0.055, v, d * 0.92, 0.14, M), l = this.lp(1150, 0.4, e); this.osc('sawtooth', f, t, d + 0.25, l, 5); this.osc('triangle', f, t, d + 0.25, l, -6); this.osc('triangle', f * 2, t, d + 0.25, l, 2); break; }
      // corda di nylon
      case 'pluck': { const L = 0.75, e = this.dec(t, v, L, M, 0.005), l = this.lp(1500, 0.6, e); l.frequency.setValueAtTime(1900, t); l.frequency.exponentialRampToValueAtTime(300, t + 0.32); const g = c.createGain(); g.gain.value = 0.5; g.connect(l); this.osc('sawtooth', f, t, L, g); this.osc('triangle', f, t, L, l); break; }
      case 'whistle': { const e = this.env(t, 0.07, v, d, 0.2, M), o = this.osc('sine', f, t, d + 0.4, e); o.frequency.setValueAtTime(f * 0.965, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); this.vib(o, f, 0.008, t, 0.14); this.air(f, v * 0.3, t, d, M); break; }
      case 'bell': { for (const [k, g, q] of [[1, 1, 1.5], [2.01, 0.22, 0.7], [2.76, 0.1, 0.4]]) this.osc('sine', f * k, t, q, this.dec(t, v * g, q, M, 0.007)); break; }
      case 'box': { this.osc('sine', f, t, 1.7, this.dec(t, v * 1.05, 1.6, M, 0.006)); this.osc('triangle', f * 2, t, 0.6, this.dec(t, v * 0.12, 0.5, M, 0.005)); this.osc('sine', f * 5.1, t, 0.14, this.dec(t, v * 0.035, 0.12, M, 0.003)); break; }
      // console vecchia, televisore in un'altra stanza
      case 'chip': { const e = this.env(t, 0.012, v * 1.25, d * 0.8, 0.09, M), l = this.lp(1300, 0.4, e); this.osc('square', f, t, d + 0.15, l); break; }
      case 'lead': { const e = this.env(t, 0.022, v, d * 0.9, 0.13, M), l = this.lp(m < 50 ? 420 : 1500, 0.5, e); this.osc('sawtooth', f, t, d + 0.25, l, 5); this.osc('triangle', f, t, d + 0.25, l, -5); break; }
      // fiati con la sordina
      case 'brass': { const e = this.env(t, 0.06, v, d * 0.92, 0.18, M), l = this.lp(500, 0.5, e); l.frequency.setValueAtTime(380, t); l.frequency.linearRampToValueAtTime(1250, t + 0.16); this.osc('sawtooth', f, t, d + 0.3, l, 5); this.osc('triangle', f, t, d + 0.3, l, -5); break; }
      case 'strings': { const e = this.env(t, 0.6, v, Math.max(0.6, d - 0.3), 1.1, M), l = this.lp(900, 0.3, e); for (const q of [-8, 8]) this.osc('sawtooth', f, t, d + 1.2, l, q); break; }
      case 'theremin': { const e = this.env(t, 0.11, v, d, 0.26, M), o = this.osc('sine', f, t, d + 0.45, e), p = this.lastM.th ?? f; o.frequency.setValueAtTime(p, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.2); this.lastM.th = f; this.vib(o, f, 0.012, t, 0.12); break; }
    }
  }

  // ───────────── effetti ─────────────
  private smp(n: string, v = 1, rate = 1, t = 0, out: AudioNode = this.fx, dur = 0) { const b = this.buf[n], c = this.ctx; if (!b || !c) return false; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(out); s.start(Math.max(t, c.currentTime)); if (dur) { g.gain.setTargetAtTime(0, c.currentTime + dur, 0.2); } return true; }
  private tone(type: OscillatorType, f0: number, f1: number, d: number, v: number, at = 0, a = 0.004) { const t = this.ctx!.currentTime + at, e = this.dec(t, v, d, this.fx, a), o = this.osc(type, f0, t, d + 0.02, e); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); }
  private noise(d: number, f0: number, f1: number, q: number, v: number, at = 0, type: BiquadFilterType = 'bandpass', a = 0.003) { const c = this.ctx!, t = c.currentTime + at, e = this.dec(t, v, d, this.fx, a), b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); b.connect(e); const s = c.createBufferSource(); s.buffer = this.noiseB; s.loop = true; s.connect(b); s.start(t, Math.random()); s.stop(t + d + 0.02); }
  private boing(f = 170, d = 0.5, v = 0.3) { const c = this.ctx!, t = c.currentTime, e = this.dec(t, v, d, this.fx), o = this.osc('triangle', f, t, d, e); for (let i = 0; i < 14; i++) o.frequency.linearRampToValueAtTime(f * (1.5 + (i % 2 ? 0.55 : -0.5) * (1 - i / 14)), t + (i / 14) * d); }

  sfx(n: string, v = 1) {
    const c = this.ctx; if (!c || c.state !== 'running' || G.save.d.mute || G.game?.silent) return; const now = c.currentTime, gap = n === 'step' || n === 'blip' ? 0.09 : 0.035; if (now - (this.last[n] ?? -1) < gap) return; this.last[n] = now; const S = (k: string, g = 1, r = 1) => this.smp(k, g * v, r), R = 0.94 + Math.random() * 0.12;
    switch (n) {
      case 'step': this.noise(0.05, 520 * R, 240, 1.2, 0.075 * v); break;
      case 'jump': this.tone('square', 260, 620, 0.13, 0.055 * v); S('jump', 0.16); this.noise(0.09, 700, 1600, 1, 0.05); break;
      case 'land': S('thud1', 0.35, 1.3); break;
      case 'splat': this.noise(0.16, 900, 160, 1.4, 0.5 * v); this.tone('sine', 190, 48, 0.16, 0.5); S('hitwall', 0.35); this.tone('square', 480, 90, 0.2, 0.06, 0.05); break;
      case 'launch': S('hurt', 0.3); this.tone('triangle', 260, 1500, 0.5, 0.2, 0.04); S('wood1', 0.7, 0.8); break;
      case 'pop': S('champagne', 0.6); S('death2', 0.22); break;
      case 'burn': S('flamer', 0.8); S('death1', 0.3); break;
      case 'splash': S('splash', 0.7); this.tone('sine', 420, 130, 0.35, 0.16, 0.12); break;
      case 'grab': S('wood2', 0.6, 0.7); this.tone('sawtooth', 300, 60, 0.28, 0.13); this.tone('sine', 120, 70, 0.2, 0.3, 0.2); break;
      case 'fall': this.tone('triangle', 1250, 150, 0.8, 0.17); break;
      case 'poof': S('lily', 0.2, 1.2); this.noise(0.24, 700, 2400, 0.8, 0.22 * v, 0, 'bandpass', 0.02); break; case 'poof2': this.noise(0.24, 2400, 500, 0.8, 0.22 * v, 0, 'bandpass', 0.02); this.tone('triangle', 620, 300, 0.12, 0.12); break;
      case 'swing': this.noise(0.13, 900, 3200, 1.6, 0.16, 0, 'bandpass', 0.03); break;
      case 'smash': S('woodsplit', 0.85, R); S('thud1', 0.45); S('jingle', 0.13, 1.4); break;
      case 'break': S('woodsplit', 0.6 , 0.8 * R); S('wood2', 0.5, 0.9); S('jingle', 0.16, 1.2); break;
      case 'creak': { for (let i = 0; i < 4; i++) this.tone('sawtooth', 210 + i * 42 * R, 170 + i * 50, 0.045, 0.05 * v, i * 0.035); break; }
      case 'slam': S('thud2', 0.9, R); S('wood1', 0.8, 0.62); this.noise(0.2, 380, 90, 0.8, 0.42 * v); break;
      case 'thud': S('thud2', 0.6, 1.15 * R); break; case 'bonk': S('d_woodblk', 0.7, 0.8 * R); this.tone('sine', 420, 180, 0.12, 0.3 * v); break;
      case 'squeak': this.tone('sine', 1500, 2300, 0.09, 0.09 * v); this.tone('sine', 2100, 1600, 0.09, 0.09 * v, 0.09); break;
      case 'zoom': this.noise(0.42, 500, 2600, 1.3, 0.26 * v, 0, 'bandpass', 0.05); this.tone('sawtooth', 110, 260, 0.34, 0.06 * v); break;
      case 'aim': this.tone('sine', 700, 760, 0.07, 0.09 * v); this.tone('sine', 900, 960, 0.07, 0.09 * v, 0.1); break; case 'lock': for (const k of [0, 0.08, 0.16]) this.tone('square', 1250, 1250, 0.045, 0.05 * v, k); break;
      case 'shot': S('champagne', 0.7, 1.2); this.noise(0.2, 2600, 500, 1, 0.24 * v); break; case 'glass': S('glass', 0.7, R); this.noise(0.14, 5200, 3000, 2, 0.14 * v); break;
      case 'clack': S('wood1', 0.75, 1.1 * R); S('d_rim', 0.4, 0.8); break; case 'growl': this.tone('sawtooth', 92, 62, 0.26, 0.2 * v); this.tone('square', 60, 44, 0.24, 0.12 * v); break;
      case 'snap': S('clap', 0.9, 0.8); S('wood1', 0.6, 0.8); break; case 'rumble': S('timproll', 0.4, 0.8); this.noise(0.7, 130, 80, 0.8, 0.4 * v, 0, 'lowpass'); break;
      case 'roll': this.noise(0.2, 160, 90, 0.8, 0.2 * v, 0, 'lowpass', 0.05); break; case 'fwip': this.noise(0.12, 1500, 4200, 1.8, 0.24 * v, 0, 'bandpass', 0.02); break; case 'stick': S('d_rim', 0.9, 0.6); this.boing(260, 0.3, 0.13 * v); break;
      case 'throw': this.tone('triangle', 330, 820, 0.2, 0.14 * v); break; case 'punch': this.boing(150, 0.34, 0.24 * v); S('thud1', 0.6); break; case 'flame': S('flame', 0.8, 1.2); this.noise(0.4, 700, 260, 0.6, 0.2 * v, 0, 'bandpass', 0.06); break;
      // gomma piena: schiocco, molla lunga che scende di tono e un fischietto finale
      case 'pallone': this.noise(0.05, 1400, 300, 1.2, 0.5 * v); this.tone('sine', 150 * R, 72, 0.16, 0.6 * v); this.boing(250 * R, 0.62, 0.34 * v); this.tone('triangle', 900 * R, 1900, 0.34, 0.07 * v, 0.1); break;
      case 'osso': S('d_woodblk', 0.5, (0.7 + Math.random() * 0.9)); this.noise(0.05, 380 * R, 150, 1, 0.3 * v); break;
      case 'tonfo': S('thud2', 0.8, 0.85 * R); this.tone('sine', 120 * R, 46, 0.18, 0.55 * v); S('d_woodblk', 0.35, 0.6 * R); break;
      case 'strillo': S('hurt', 0.2, 1.15 * R); this.tone('triangle', 620 * R, 1500 * R, 0.16, 0.08 * v); this.tone('triangle', 1500 * R, 420, 0.42, 0.09 * v, 0.16); break;
      case 'rialza': this.tone('square', 210 * R, 330, 0.1, 0.045 * v); this.tone('square', 190 * R, 420, 0.13, 0.045 * v, 0.17); this.tone('sine', 1500, 2100, 0.08, 0.05 * v, 0.34); break;
      case 'chomp': this.noise(0.09, 900, 200, 1.4, 0.5 * v); S('thud1', 0.6, 0.8); this.tone('sine', 180, 60, 0.2, 0.4 * v, 0.08); break;
      case 'scratch': this.noise(0.09, 2600 + Math.random() * 1800, 1800, 3, 0.16 * v); break;
      case 'scan': this.tone('sawtooth', 90, 160, 0.9, 0.05 * v); this.noise(0.9, 1200, 2600, 3, 0.12 * v); break;
      case 'vento': this.noise(1.9, 260, 900, 0.7, 0.4 * v); this.noise(1.6, 900, 380, 1.6, 0.16 * v); break;
      case 'boing': this.boing(185 * R, 0.42, 0.26 * v); break; case 'ghost': this.tone('sine', 300, 430, 0.45, 0.13 * v, 0, 0.12); break; case 'whip': this.noise(0.11, 900, 5200, 2, 0.35 * v); S('knock', 0.6); break;
      case 'laser': this.tone('sawtooth', 1300, 380, 0.24, 0.08 * v); break; case 'fuse': S('sizzle', 1.1, 1.4); for (let i = 0; i < 5; i++) this.tone('square', 900 + i * 150, 900 + i * 150, 0.04, 0.045 * v, i * 0.12); break; case 'boom': S('boom', 0.85, 1.35); this.noise(0.45, 900, 70, 0.6, 0.7 * v, 0, 'lowpass'); break;
      case 'bell': for (const k of [0, 0.16]) { this.tone('sine', 1180, 1180, 0.3, 0.1 * v, k); this.tone('sine', 2960, 2960, 0.12, 0.05 * v, k); } break; case 'alert': this.tone('square', 620, 990, 0.09, 0.08 * v); this.tone('square', 990, 990, 0.13, 0.08 * v, 0.09); break;
      case 'jumpy': this.tone('triangle', 200, 560, 0.24, 0.2 * v); break; case 'rip': S('guiro', 0.5, 0.7); this.noise(0.26, 2600, 700, 0.8, 0.4 * v); S('thud1', 0.5); break; case 'smack': S('clap', 0.8, 0.7 * R); S('thud1', 0.5, 1.3); break; case 'laugh': for (let q = 0; q < 5; q++) { const b0 = 210 + q * 82 + Math.random() * 50, o = Math.random() * 0.22, sp = 0.115 + Math.random() * 0.03; for (let i = 0; i < 6; i++) { const f = b0 * (1.28 - i * 0.07); this.tone('sawtooth', f * 1.18, f * 0.82, 0.085, (0.15 - i * 0.014) * v, o + i * sp, 0.012); this.tone('square', f * 2.36, f * 1.7, 0.06, 0.035 * v, o + i * sp, 0.008); } } S('clap', 0.18 * v, 1.6); break; case 'giggle': for (let i = 0; i < 6; i++) this.tone('triangle', 900 + (i % 2) * 260, 700 + (i % 2) * 260, 0.06, 0.12 * v, i * 0.075); break;
      case 'steam': this.noise(0.6, 3600, 2400, 0.6, 0.13 * v, 0, 'highpass', 0.05); break; case 'checkpoint': S('checkpoint', 0.55); this.tone('sine', 1046, 1046, 0.5, 0.13); this.tone('sine', 1568, 1568, 0.6, 0.11, 0.09); break;
      case 'paper': this.noise(0.13, 2400, 4800, 0.8, 0.14); break; case 'chest': S('victory', 0.42); S('d_rim', 0.5, 0.5); break;
      case 'fanfare': { [[523, 0], [659, 0.11], [784, 0.22], [1046, 0.33], [784, 0.5], [1046, 0.6]].forEach(([f, t], i) => { this.tone('square', f, f, i === 5 ? 0.8 : 0.16, 0.075, t); this.tone('triangle', f / 2, f / 2, i === 5 ? 0.8 : 0.16, 0.13, t); this.tone('sawtooth', f * 1.5, f * 1.5, i === 5 ? 0.7 : 0.12, 0.028, t); }); S('d_crash', 0.2); break; }
      case 'item': S('item', 0.5); break; case 'door': S('door', 0.7, 1.3); S('jingle', 0.3); break; case 'locked': S('knock', 0.8, 0.7); this.tone('square', 150, 120, 0.12, 0.09); break; case 'gate': S('d_cow', 0.3, 0.5); S('thud1', 0.6); break;
      case 'skip': S('skip', 0.3); break; case 'select': S('select', 0.4); break; case 'ability': S('ability', 0.6); break; case 'coin': this.tone('square', 988, 988, 0.07, 0.07); this.tone('square', 1318, 1318, 0.3, 0.07, 0.07); break; case 'blip': this.tone('square', 660, 660, 0.03, 0.03); break;
      case 'horn': S('horn', 0.75, 0.62); this.tone('sawtooth', 233, 233, 0.7, 0.16); this.tone('sawtooth', 294, 294, 0.7, 0.14); break; case 'truckhit': S('boom', 1, 1.1); S('hitwall', 0.6, 0.7); S('scratch', 0.35); this.noise(0.5, 1800, 120, 0.7, 0.7); break;
      case 'steps': this.noise(0.05, 300, 150, 1, 0.1 * v); break; case 'dark': S('thud3', 0.8, 0.8); this.tone('sawtooth', 120, 50, 0.6, 0.12); break; case 'neon': for (let i = 0; i < 5; i++) this.noise(0.035, 3200, 2600, 6, 0.12, i * 0.09 + Math.random() * 0.04); break;
      case 'hurt': S('hitwall', 0.6); S('thud2', 0.8); this.tone('square', 300, 70, 0.3, 0.1); break;
      default: S(n, 0.55); // tutti gli altri nomi corrispondono direttamente a un campione
    }
  }
}
