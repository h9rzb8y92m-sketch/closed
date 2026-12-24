// Preparazione di un reparto, a saracinesca abbassata: tutto ciò che di solito si paga mentre si gioca si paga qui.
//  1. gli shader si compilano;  2. ogni modello, anche quelli ancora nascosti, passa alla scheda video;
//  3. si misura quanto costa davvero un fotogramma su QUESTO dispositivo e si scelgono dettagli, risoluzione, ombre e frequenza.
import * as THREE from 'three';
import { G } from './ctx';
import { view } from './Screen';
import { detail } from './Detail';
import { turbo } from './Turbo';
import { MAT_KRAFT } from '../graphics/Shape';
import { clamp } from './util';

export interface Tune { /** pixel per punto */ pr: number; /** fotogrammi al secondo da tenere */ hz: number; /** ombre ogni tanti fotogrammi */ sh: number }
const pause = () => new Promise<void>((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 140); });
const KEY = 'closed.tempi', read = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>; } catch { return {}; } };

export class Prep {
  /** ultima taratura */ tune: Tune | null = null; /** ultima misura, per chi vuole i dettagli */ info = '';
  /** Secondi previsti per preparare `what`: si impara da come è andata le altre volte. */
  guess(what: string, first: number) { return (read()[what] ?? first * (read().k ?? 1000)) / 1000; }
  learn(what: string, ms: number, first: number) { try { const t = read(); t[what] = Math.round(ms); t.k = Math.round(ms / first); localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* senza memoria si va a stima */ } }

  /** `on` riceve l'avanzamento da 0 a 1. */
  async run(measure: boolean, on: (k: number) => void = () => { /* nessuno guarda */ }) {
    const g = G.game, r = g.renderer, w = measure ? 0.62 : 1; g.prepping = true;
    try {
      on(0.04); await pause(); await Promise.race([r.compileAsync(g.scene, G.cam.cam).catch(() => { /* si compila al primo uso */ }), new Promise((q) => setTimeout(q, 6000))]); on(0.2 * w); await pause();
      await this.upload((k) => on((0.2 + 0.8 * k) * w)); if (measure) await this.measure((k) => on(w + (1 - w) * k)); on(1);
    } finally { g.prepping = false; g.refit(); }
  }

  /** Disegna in un francobollo una copia di ogni modello, a gruppetti: così arrivano tutti in memoria senza fermare l'animazione. */
  private async upload(on: (k: number) => void) {
    const g = G.game, r = g.renderer, sc = g.scene, seen = new Set<string>(), ghosts: THREE.Mesh[] = [], kids = sc.children.filter((o) => !(o as THREE.Light).isLight && o !== g.sunTarget);
    sc.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !m.geometry.attributes.position) return; const mt = m.material as THREE.Material, k = m.geometry.uuid + (Array.isArray(mt) ? '' : mt.uuid) + m.castShadow; if (seen.has(k)) return; seen.add(k); const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.frustumCulled = false; c.matrixAutoUpdate = false; ghosts.push(c); });
    ghosts.push(new THREE.Mesh(G.player.hero.head.geometry, MAT_KRAFT)); ghosts[ghosts.length - 1].frustumCulled = false; const vis = kids.map((o) => o.visible), box = new THREE.Group(); sc.add(box); const N = 20;
    for (let i = 0; i < ghosts.length; i += N) { kids.forEach((o) => { o.visible = false; }); const part = ghosts.slice(i, i + N); box.add(...part); r.setViewport(0, 0, 8, 8); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; r.render(sc, G.cam.cam); box.remove(...part); kids.forEach((o, j) => { o.visible = vis[j]; }); on(Math.min(1, (i + N) / ghosts.length)); await pause(); }
    box.removeFromParent(); g.refit();
  }

  /** Quanto costa un fotogramma? Si prova nei punti più affollati, a due risoluzioni, con e senza ombre. */
  private async measure(on: (k: number) => void) {
    const g = G.game, r = g.renderer, L = G.level, gl = r.getContext(), px = new Uint8Array(4), P = G.player, cam = G.cam;
    // passo della pagina, a riposo
    const gaps: number[] = []; let last = 0; for (let i = 0; i < 16; i++) { await new Promise<void>((q) => { const s = setTimeout(q, 200); requestAnimationFrame((t) => { clearTimeout(s); if (last) gaps.push(t - last); last = t; q(); }); }); } const gap = gaps.sort((a, c) => a - c)[gaps.length >> 1] || 16.7, page = clamp(1000 / gap, 30, 360), hz = [60, 75, 90, 120, 144, 165, 240].reduce((a, c) => (Math.abs(c - page) < Math.abs(a - page) ? c : a)), scr = turbo.on ? hz * 2 : hz;
    const cost = (n: number, sh: boolean) => { const t0 = performance.now(); for (let i = 0; i < n; i++) { r.shadowMap.needsUpdate = sh; r.render(g.scene, cam.cam); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; };
    const size = (pr: number) => { r.setPixelRatio(pr); r.setSize(view.w, view.h, false); };
    const at = (x: number, y: number, z: number) => { cam.snap(new THREE.Vector3(x, y, z)); for (let i = 0; i < 3; i++) cam.update(0.2, new THREE.Vector3(x, y, z), 0, 0, null); for (const t of L.traps) t.root.visible = !t.hidden && Math.max(Math.abs(t.x - x), Math.abs(t.z - z)) < t.range; };
    const home = P.pos.clone(), F = L.flags, V = F.length ? [...new Set([0, F.length >> 1, F.length - 1])].map((i) => [F[i].sx, F[i].y, F[i].sz]) : [[home.x, home.y, home.z]];
    /** costo pieno, senza ombre e a risoluzione ridotta, nel punto peggiore; null se è lentissimo */
    const probe = async (max: number, k0: number, k1: number) => {
      size(max); let worst = V[0], top = 0; const tick = (i: number) => on(k0 + ((k1 - k0) * i) / (V.length + 3)); for (let i = 0; i < V.length; i++) { const v = V[i]; at(v[0], v[1], v[2]); cost(1, true); let c = cost(1, true); if (c > 140) { this.info = `lento: ${c.toFixed(0)} ms`; return null; } c = cost(clamp(Math.ceil(26 / c), 2, 8), true); if (c > top) { top = c; worst = v; } tick(i + 1); await pause(); }
      at(worst[0], worst[1], worst[2]); const best = async (sh: boolean) => { let m = 1e9; for (let i = 0; i < 4; i++) { const c = cost(clamp(Math.ceil(36 / Math.max(top, 0.5)), 2, 14), sh), was = m; m = Math.min(m, c); await pause(); if (i && Math.abs(was - c) < m * 0.12) break; } return m; };
      const full = await best(true); tick(V.length + 1); const bare = await best(false); tick(V.length + 2); const lo = max * 0.6; size(lo); cost(2, true); const small = await best(true); return { full, shadow: Math.max(0, full - bare), small, max, lo };
    };
    if (!detail.low) {
      const q = await probe(g.maxPr, 0, detail.auto ? 0.6 : 1);
      // con tutto acceso un fotogramma deve costare meno di 6,5 ms, il 40% del tempo dei 60 Hz: il resto serve a simulazione, pagina e calore. Chi non ci sta passa ai dettagli ridotti
      if (detail.auto && (!q || q.full > 6.5)) { detail.drop(); g.quality(); } else if (q) this.pick(q.full, q.shadow, q.small, q.max, q.lo, Math.min(scr, detail.cap)); else this.set({ pr: 1, hz: 60, sh: 3 }, this.info);
    }
    if (detail.low) { const q = await probe(g.maxPr, 0.6, 1); if (q) this.spare(q.full, q.shadow, q.small, q.max, q.lo); else this.set({ pr: 1, hz: 60, sh: 3 }, `${this.info} (ridotti)`); }
    for (const t of L.traps) t.root.visible = t.awake && !t.hidden; cam.snap(home); cam.update(0, home, 0, 0, null); on(1);
  }

  /** costo = fisso + per pixel. Si tiene un terzo di margine: un dispositivo caldo rallenta. */
  private pick(full: number, shadow: number, small: number, max: number, lo: number, scr: number) {
    const b = Math.max(0.0001, (full - small) / (max * max - lo * lo)), a = Math.max(0.2, full - b * max * max), fit = (hz: number, sh: number) => Math.sqrt(Math.max(0, ((1000 / hz) * 0.66 - (a - shadow * (1 - 1 / sh))) / b)), q = (v: number) => Math.round(Math.min(max, v) * 20) / 20, fast = Math.min(scr, 120), say = `${full.toFixed(1)} ms a ${max.toFixed(2)}×, ombre ${shadow.toFixed(1)}, schermo ${scr} Hz`;
    if (fast > 65) for (const sh of [1, 2]) { const p = fit(fast, sh); if (p >= max * 0.74) { this.set({ pr: q(p), hz: fast, sh }, say); return; } }
    for (const sh of [1, 2, 3]) { const p = fit(60, sh); if (p >= Math.min(1.25, max) || sh === 3) { this.set({ pr: Math.max(1, q(p)), hz: 60, sh }, say); return; } }
  }
  /** Dettagli ridotti: 60 fissi, ombre un fotogramma sì e uno no, e la risoluzione più alta che lascia quasi metà del tempo libero. */
  private spare(full: number, shadow: number, small: number, max: number, lo: number) {
    const b = Math.max(0.0001, (full - small) / (max * max - lo * lo)), a = Math.max(0.2, full - b * max * max), fit = (sh: number) => Math.sqrt(Math.max(0, (9 - (a - shadow * (1 - 1 / sh))) / b)), sh = fit(2) < 1.15 ? 3 : 2;
    this.set({ pr: clamp(Math.round(fit(sh) * 20) / 20, 1, max), hz: 60, sh }, `${full.toFixed(1)} ms a ${max.toFixed(2)}×, ombre ${shadow.toFixed(1)}, dettagli ridotti`);
  }
  private set(t: Tune, info: string) { this.tune = t; this.info = info; }
}
