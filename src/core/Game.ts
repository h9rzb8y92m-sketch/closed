// Cuore del gioco: loop a passo fisso, stati, transizioni, scene scriptate, checkpoint e respawn.
import { PC } from './Desktop';
import { Pad } from './Pad';
import { Smooth } from './Smooth';
import { viti } from '../levels/Secrets';
import { titleEggs } from '../ui/Eggs';
import { detail } from './Detail';
import { onFit, view } from './Screen';
import { turbo } from './Turbo';
import * as THREE from 'three';
import { G } from './ctx';
import { InputManager } from './InputManager';
import { AudioEngine } from './AudioEngine';
import { SaveManager } from './SaveManager';
import { CameraController } from './CameraController';
import { ParticleSystem } from '../graphics/ParticleSystem';
import { CUT, mesh } from '../graphics/Shape';
import { Player } from '../entities/Player';
import { Level, tickWater, Theme } from '../levels/LevelBuilder';
import { FLOORS, floorDef, rank, via } from '../levels';
import { HUD, $, el, tap } from '../ui/HUD';
import { DevMode } from '../ui/DevMode';
import { Regia, tier } from './Regia';
import { Haptics, type Cue } from './Haptics';
import { Gnuffo } from '../entities/Gnuffo';
import { Wits } from './Wits';
import { LANGS, T, type Lang } from './i18n';
import { playIntro } from './Intro';
import { RELEASED, VERSION } from '../version';
import type { Trap } from '../entities/Traps';
import type { Flag, Item } from '../entities/Interactables';
import { clamp } from './util';
import { warmMenu } from '../ui/WardrobeMenu';
import { Insane, insane } from './Insane';
import { Prep } from './Prep';
import { Loading } from '../ui/Loading';

const DT = 1 / 60;
/** Copione: `yield n` aspetta n secondi, `yield () => bool` aspetta una condizione. */
export type Script = Generator<number | (() => boolean), void, void>;

export class Game {
  state: 'boot' | 'title' | 'play' = 'boot';
  scene = new THREE.Scene(); renderer: THREE.WebGLRenderer; prep = new Prep(); loading = new Loading(); /** saracinesca abbassata: niente simulazione, si prepara il reparto */ prepping = false; get sunTarget() { return this.sun.target; } /** densità massima utile su questo schermo */ get maxPr() { return Math.min(devicePixelRatio || 1, detail.low ? 1.5 : PC ? 3 : 2); } /** quanti giri di schermo per ogni fotogramma disegnato */ private skip = 1; private turn = 0; private hemi = new THREE.HemisphereLight(0xffffff, 0xb0a090, 1.7); private sun = new THREE.DirectionalLight(0xffffff, 2.2); private lamp = new THREE.PointLight(0xffe2b0, 0, 15, 1.2);
  private acc = 0; private last = 0; private stop = 0; private scripts: { g: Script; w: number | (() => boolean); keep: boolean }[] = []; private uis: (() => void)[] = []; private cur: Item | null = null;
  private slow = 0; private fpsT = 0; private fpsN = 0; private pr = 1; private saveT = 0; /** resi di fila nello stesso tratto */ stuck = 0; private foundM: THREE.Mesh | null = null; focus: THREE.Vector3 | null = null; private pad = new Pad(); private smooth = new Smooth(); /** il mondo si sta muovendo: né pausa né fermo-immagine */ private live = false; private byFrame = false; /** fotogrammi al secondo misurati e frequenza dello schermo */ fps = 60; private hz = 60; private top = 360; private gaps: number[] = []; private fps0 = 0; private pr0 = 1; private every = 1 / 60; private lastT = 0; private sunOff = new THREE.Vector3(-8, 17, 7); private sun0 = 2; private sunB = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)]; private busy = false; private fading = false; private fog: THREE.Fog | null = null; private hemi0 = 1;
  /** disattiva suoni e rendering durante il collaudo automatico */ silent = false; frozen = false; noIntro = false; deathsHere = 0; ending = false;

  constructor() {
    G.game = this; G.save = new SaveManager(); G.input = new InputManager($('touch'), $('stick')); G.audio = new AudioEngine(); G.cam = new CameraController(); G.haptics = new Haptics(); document.documentElement.lang = G.save.d.lang; G.fx = new ParticleSystem();
    const make = (canvas: HTMLCanvasElement | OffscreenCanvas) => new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), cv = $('gl') as HTMLCanvasElement; try { this.renderer = make(turbo.take(cv)); } catch (e) { if (!turbo.on) throw e; this.renderer = make(turbo.giveUp(cv)); } const r = this.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
    this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(1024, 1024); s.bias = -0.0006; s.normalBias = 0.03; const c = s.camera; c.left = c.bottom = -17; c.right = c.top = 17; c.near = 1; c.far = 60; this.scene.add(this.hemi, this.sun, this.sun.target, this.lamp, G.fx.group);
    G.player = new Player(); this.scene.add(G.player.hero.root, G.player.corpse.root); for (const o of [G.player.hero.root, this.sun, this.sun.target, this.lamp, G.fx.group]) this.smooth.skip.add(o); G.hud = new HUD(); G.dev = new DevMode(); G.regia = new Regia(); G.gnuffo = new Gnuffo(); G.wits = new Wits(); G.insane = new Insane(); G.player.refreshLook();
    G.input.onAny = () => G.audio.unlock(); G.input.jumpAllowed = () => G.save.skill('salto'); G.input.onKey = (k) => { if (k === 'escape' || k === 'p') { if (this.uis.length) this.uis[this.uis.length - 1](); else if (this.state === 'play') G.hud.menu(); } else if ((k === 'e' || k === 'enter' || k === ' ') && !$('dialog').hidden) G.hud.closeDialog(); else if ((k === 'e' || k === 'enter') && this.state === 'play') G.regia.nudge(); };
    this.quality(); let dpr = devicePixelRatio; const again = () => { if (devicePixelRatio !== dpr) { dpr = devicePixelRatio; this.quality(); } else this.resize(); }; onFit(again); addEventListener('resize', () => { if (devicePixelRatio !== dpr) again(); }); this.resize();
    addEventListener('pagehide', () => { G.save.write(); G.regia.saveAlbum(); }); document.addEventListener('visibilitychange', () => { this.last = 0; G.input.release(); if (document.hidden) { G.save.write(); if (this.state === 'play' && !this.uis.length && !this.busy) G.hud.menu('opzioni'); } });
  }
  // ───────────── resa ─────────────
  /** Applica la taratura scelta per questo dispositivo (vedi Prep). */
  refit() { const t = this.prep.tune, m = this.maxPr; this.pr = this.pr0 = t ? Math.min(m, t.pr) : m; if (t) { this.shEvery = t.sh; this.top = this.hz = Math.min(t.hz, detail.cap); this.fps0 = this.slow = 0; turbo.rest = this.top <= 65; } this.gaps.length = 0; this.fpsT = this.fpsN = 0; this.last = 0; this.renderer.setPixelRatio(this.pr); this.resize(); }
  /** Dettagli cambiati a mano o dal dispositivo in affanno: valori prudenti subito, misura vera al prossimo caricamento. */
  retune() { const m = this.maxPr; this.prep.tune = detail.low ? { pr: Math.min(m, 1.35), hz: 60, sh: 2 } : { pr: m, hz: Math.min(detail.cap, Math.max(60, this.hz)), sh: 1 }; this.quality(); this.refit(); }
  quality() { const lo = detail.low; this.pr = this.pr0 = Math.min(this.maxPr, this.prep.tune?.pr ?? 9); G.fx.mul = lo ? 0.5 : 1; this.renderer.setPixelRatio(this.pr); this.sun.shadow.radius = lo ? 0 : 1; this.veils(); const sz = PC && !lo ? 2048 : 1024; if (this.sun.shadow.mapSize.x !== sz) { this.sun.shadow.mapSize.set(sz, sz); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } this.resize(); }
  /** Coni di luce nell'aria: belli, ma coprono mezzo schermo di trasparenze. */
  private veils() { const o = G.level?.veil; if (o) o.visible = !detail.low; G.cam.short = detail.low; }
  private resize() { const { w, h } = view; this.renderer.setSize(w, h, false); G.cam.resize(w, h); }
  /** Telefono girato in verticale: tutto fermo, silenzio compreso, finché non torna in orizzontale. */
  turned(on: boolean) { G.input.release(); this.last = 0; const c = G.audio.ctx; if (on) void c?.suspend(); else { if (!document.hidden) void c?.resume(); if (this.state === 'play') { G.player.safe = Math.max(G.player.safe, 1); if (!this.inUI) G.wits.turned(); } } }
  theme(t: Theme) { this.scene.background = new THREE.Color(t.bg); this.fog = t.fog ? new THREE.Fog(t.bg, t.fog[0], t.fog[1]) : null; this.hemi.color.set(t.sky); this.hemi.groundColor.set(t.ground); this.hemi0 = t.hemi * 0.8; this.sun.color.set(t.sun); this.sun.intensity = this.sun0 = t.sunI * 1.12; this.sunOff.set(t.sunDir[0] * 1.15, t.sunDir[1] * 0.8, t.sunDir[2] * 0.9); this.lamp.intensity = t.lamp ?? 0; this.lamp.visible = !!t.lamp; const z = this.sunOff.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(); this.sunB = [x, z.clone().cross(x)]; }
  render(a: number, dt = 0) {
    const p = G.player, r = p.hero.root; p.render(a, dt); if (dt) G.cam.update(dt, r.position, p.state === 'alive' ? p.go.x : 0, p.state === 'alive' ? p.go.z : 0, this.focus);
    // la mappa d'ombra segue la scena a scatti di un texel per non sfarfallare
    // (scatti misurati sulla griglia della mappa, non su quella del pavimento: è inclinata)
    const f = G.cam.focus, q = 34 / this.sun.shadow.mapSize.x, S = this.sunB, c = this.sun.target.position.set(f.x, f.y, f.z - 1.5), u = c.dot(S[0]), v = c.dot(S[1]); c.addScaledVector(S[0], Math.round(u / q) * q - u).addScaledVector(S[1], Math.round(v / q) * q - v); this.sun.position.copy(c).add(this.sunOff); this.lamp.position.set(r.position.x, r.position.y + 5, r.position.z + 2.4);
    const li = G.insane.light; this.hemi.intensity = this.hemi0 * (G.cam.map ? 1.5 : 1) * li; this.sun.intensity = this.sun0 * li; this.scene.fog = G.cam.map || G.cam.mul > 1 ? null : this.fog; CUT.hero.value.set(r.position.x, r.position.y, r.position.z, (this.state === 'play' || this.state === 'title') && !G.cam.map && !G.cam.cine ? 1 : 0); CUT.eye.value.copy(G.cam.cam.position); this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = !dt || dt < 0.001 || ++this.shN % this.shEvery === 0; this.renderer.render(this.scene, G.cam.cam); G.regia.capture(this.renderer, G.cam.cam); if (dt) G.dev.frame(dt);
  }
  start() {
    const loop = (t: number) => {
      requestAnimationFrame(loop); if (this.frozen || this.prepping || view.turned) return; const d = (t - this.lastT) / 1000; this.lastT = t; if (d > 0 && d < 0.1) this.every += (d - this.every) * 0.1;
      // schermo più veloce del dispositivo: meglio 60 regolari che 80 a singhiozzo
      this.skip = this.top <= 65 && !turbo.on ? Math.max(1, Math.round(1 / this.every / 60)) : 1; if (++this.turn % this.skip) return;
      this.frame(t); turbo.between(t, this.every, !this.uis.length && !document.hidden, (m) => { if (!this.frozen && !this.prepping && !view.turned) this.frame(m); });
    }; requestAnimationFrame(loop);
  }
  private frame(t: number) {
    if (!this.last) this.last = t; let dt = Math.max(0, (t - this.last) / 1000); this.last = t; if (dt > 0.25) dt = 0.25; this.pad.poll(dt); this.adapt(dt);
    this.acc = Math.min(this.acc + dt, DT * 6); this.byFrame = true; while (this.acc >= DT) { this.acc -= DT; this.step(DT); if (!this.live) G.player.still(); this.smooth.record(this.scene); } this.byFrame = false;
    if (!G.level) return; const a = this.live ? this.acc / DT : 1; if (this.live) G.fx.step(dt); tickWater(G.level.time + (a - 1) * DT); this.smooth.apply(a); this.render(a, dt); this.smooth.restore();
  }
  /** Se il telefono fatica abbassa la risoluzione prima che se ne accorga il giocatore. */
  /** ogni quanti fotogrammi si ridisegnano le ombre: 1 di norma, di più sui telefoni in affanno */ private shEvery = 1; private shN = 0;
private adapt(dt: number) {
    if (this.uis.length) { this.fpsT = this.fpsN = this.gaps.length = 0; return; } // nei menu si va al passo della pagina: non conta
    this.fpsT += dt; this.fpsN++; this.gaps.push(dt); if (this.fpsT < 1.5) return; const want = 1 / Math.min(this.top, this.hz, 120), late = this.gaps.filter((g) => g > want * 1.7).length / this.gaps.length; const f = (this.fps = this.fpsN / this.fpsT); this.fpsT = this.fpsN = 0;
    // gli intervalli più corti dicono la frequenza dello schermo anche quando la scheda video non le sta dietro
    const gap = this.gaps.sort((a, b) => a - b)[Math.floor(this.gaps.length * 0.2)]; this.gaps.length = 0; if (gap > 0.002) this.hz = Math.min(this.top, Math.max(this.hz, 1 / gap)); const set = (pr: number) => { this.pr = pr; this.renderer.setPixelRatio(pr); this.resize(); };
    // l'obiettivo è la frequenza dello schermo, fino a 120. Contano anche gli strappi: una media buona con un fotogramma su sei in ritardo si vede eccome
    const aim = Math.min(this.hz, 120), low = f < aim * 0.8, jerky = late > 0.16 && (aim < 66 || f < aim * 0.9); if ((low || jerky) && f > 5) this.slow++; else this.slow = Math.max(0, this.slow - 1); if (this.slow < 2) return; this.slow = 0;
    // non regge nemmeno i 60: via i dettagli che pesano, una volta per tutte
    if ((f < Math.min(aim, 60) * 0.88 || (jerky && aim < 66)) && detail.drop()) { this.retune(); G.hud.say('Abbiamo tolto qualche dettaglio. Il suo dispositivo ringrazia.', 3); return; }
    if (detail.low) { if (!low) return; if (this.pr > 0.86) set(Math.max(0.85, this.pr * 0.85)); else if (this.shEvery < 4) this.shEvery++; return; } if (!low && aim < 66) return;
    if (f < 50) { if (this.pr > 1) set(Math.max(1, this.pr * 0.8)); else if (this.shEvery < 3) this.shEvery++; return; }
    const lo = Math.max(1, this.pr0 * (turbo.on ? 0.8 : 0.68)); if (!this.fps0) this.fps0 = f;
    if (this.pr > lo + 0.02) set(Math.max(lo, this.pr * 0.85)); else if (this.shEvery < 2) this.shEvery = 2;
    else { detail.settle(); this.top = this.hz = f < 100 ? Math.min(60, f) : f; const was = turbo.on; if (was) turbo.stop(); if (was || f < this.fps0 * 1.15) { this.shEvery = 1; set(this.pr0); } this.fps0 = 0; } // togliere dettagli non è servito: li si rimette e ci si accontenta di questo passo
  }

  // ───────────── simulazione ─────────────
  step(dt: number) {
    this.live = false; G.input.update(dt); if (this.uis.length) return; if (this.stop > 0) { this.stop -= dt; return; } if (!G.level) return; this.live = true;
    for (let i = 0; i < this.scripts.length; i++) { const s = this.scripts[i]; if (typeof s.w === 'number') { s.w -= dt; if (s.w > 0) continue; } else if (!s.w()) continue; const r = s.g.next(); if (r.done) { this.scripts.splice(i--, 1); } else s.w = r.value; if (this.uis.length) break; }
    const p = G.player; p.step(dt); G.regia.step(dt); G.gnuffo.step(dt); G.wits.step(dt); G.insane.step(dt); const sf = G.level.flags[G.save.d.flag]; p.sheltered = !!sf && Math.hypot(p.pos.x - sf.sx, p.pos.z - sf.sz) < 1.1 && Math.abs(p.pos.y - sf.y) < 1; G.level.update(dt); G.fx.floor = p.ground ? p.pos.y : G.fx.floor; if (!this.byFrame) G.fx.step(dt);
    if (this.state !== 'play') return;
    if (!this.ending) { G.save.d.time += dt; this.saveT += dt; if (this.saveT > 8) { this.saveT = 0; G.save.write(); } }
    let best: Item | null = null, bd = 9; if (p.state === 'alive' && !p.disguise) for (const i of G.level.items) { const d = i.dist(); if (d < i.r && d < bd && i.enabled && i.prompt()) { bd = d; best = i; } } this.cur = best; G.hud.update(dt, best ? best.prompt() : null);
    if (p.state === 'alive' && G.input.take('act') && this.cur) (this.cur as Item).use();
    if (p.state === 'dead' && !this.busy) { if (p.deadT > 0.62 && !this.fading) { this.fading = true; $('fade').classList.add('on'); } if (p.deadT > 0.78) this.respawn(); }
  }
  run(f: () => Script, keep = false) { this.scripts.push({ g: f(), w: 0, keep }); }
  /** Interrompe i copioni legati alla vita corrente (non quelli marcati `keep`). */
  private cutScripts() { this.scripts = this.scripts.filter((s) => s.keep); }
  hitstop(t: number) { this.stop = Math.max(this.stop, t); }
  /** Cambia lingua: i cartelli sono dipinti sulle insegne, quindi il reparto si ridipinge dal numeretto attuale. */
  setLang(l: Lang) { const d = G.save.d; if (d.lang === l) return; d.lang = l; document.documentElement.lang = l; G.save.write(); G.hud.refresh(); G.dev.relabel(); G.regia.drawBoard(); if (this.state === 'title') this.title(); else this.goto(d.floor, 'plain', { flag: d.flag, card: false }); }
  private uiAt = 0; private uiMenu = false;
  pushUI(close: () => void) { if (!this.uis.length) { G.wits?.pause(); this.uiAt = performance.now(); this.uiMenu = !!$('dialog').hidden; } this.uis.push(close); G.input.release(); } popUI() { this.uis.pop(); G.input.release(); this.last = 0; if (!this.uis.length) { G.wits?.resume(); if (this.uiMenu) for (const f of G.level?.paused ?? []) f((performance.now() - this.uiAt) / 1000); } } get inUI() { return this.uis.length > 0; }

  onDeath(cause: string, kind = 'fall', by: Trap | null = null) { const d = G.save.d; if (!this.ending) { d.deaths++; d.killers[cause] = (d.killers[cause] ?? 0) + 1; } this.deathsHere++; this.stuck++; G.hud.deaths(d.deaths, true); G.haptics.play(kind as Cue); G.audio.duck(0.25, 0.45); if (!this.ending) G.regia.death(kind, cause, by); if (this.stuck === 20) G.game.run(function* () { yield 2.2; G.regia.say('Un commesso si è offerto di portarla in braccio. Lo trova nel menu. Che vergogna.', 4.5); }, true); }
  get mercy() { return this.stuck >= 20 && G.save.d.flag < G.level.flags.length - 1; }
  skipSection() { const f = G.level.flags[G.save.d.flag + 1]; if (f) { G.save.d.carried++; this.checkpoint(f); this.respawn(); G.audio.sfx('laugh'); G.hud.card('Attenzione, cliente di passaggio', 'PORTATO IN BRACCIO'); G.regia.say(G.save.d.carried > 1 ? T('È la {n}ª volta. Il commesso ha chiesto un aumento.', { n: G.save.d.carried }) : 'Il commesso l’ha cullata un pochino. C’è il video.', 4); } }
  private respawn() { this.cutScripts(); this.focus = null; const L = G.level; L.resetTraps(); this.toFlag(); G.cam.snap(G.player.pos); G.audio.sfx('blip'); G.regia.newLife(); G.gnuffo.home(); G.wits.newLife(); G.insane.newLife(); if (insane() && this.stuck === 12) G.regia.say('Abbiamo rifornito i numeretti. Era diventato triste anche per noi.', 3.4); if (this.fading) { this.fading = false; $('fade').classList.remove('on'); } if (this.stuck > 0 && this.stuck % 10 === 0) G.save.write(); }
  /** Tirato fuori da un angolo senza uscita: si riparte dal numeretto, senza contare un reso. */
  unstick() { this.toFlag(); G.cam.snap(G.player.pos); G.fx.dust(G.player.pos.x, G.player.pos.y + 0.4, G.player.pos.z, 8); }
  private toFlag() { const f = G.level.flags[G.save.d.flag]; const s = f ? { x: f.sx, y: f.y, z: f.sz, a: f.a } : G.level.spawn; G.player.place(s.x, s.y, s.z, s.a); }
  checkpoint(f: Flag) { for (const g of G.level.flags) g.active = false; f.active = true; const d = G.save.d; if (f.index !== d.flag || !d.started) this.stuck = 0; d.flag = f.index; d.started = true; f.raise(); G.save.write(); G.regia.checkpoint(); }

  // ───────────── reparti ─────────────
  /** Smonta la scena corrente: copioni, oggetti, effetti, dissolvenze rimaste a metà. */
  private strike() { if (G.level) for (const f of G.level.leave) f(); this.scripts = []; this.focus = null; this.foundOff(); G.level?.dispose(); this.renderer.renderLists.dispose(); G.fx.clear(); G.hud.hint(null); this.fading = false; $('fade').classList.remove('on'); }
  load(id: number, flag = 0, card = true) {
    const def = floorDef(id); this.strike();
    const d = G.save.d; d.floor = id; d.flag = flag; if (def.sel && rank(id) > rank(d.best)) d.best = id; this.stuck = 0; this.deathsHere = 0; G.player.fire = false; G.player.speedMul = 1; G.player.corpse.root.visible = false; G.hud.boss(-1, 0); $('credits').hidden = true; $('skull').hidden = $('btns').hidden = false; this.ending = false;
    const L = def.build(); this.scene.add(L.root); this.veils(); this.theme(L.theme); L.flags.forEach((f, i) => { f.index = i; f.active = i === flag; }); L.resetTraps(); G.regia.newLife(); this.toFlag(); G.player.refreshLook(); G.cam.set(L.baseCam); G.cam.snap(G.player.pos); G.hud.refresh(); G.audio.setTheme(L.theme.music); if (card && def.sel) G.hud.card(def.where, def.title); this.last = 0; this.renderer.compile(this.scene, G.cam.cam); G.save.write(); L.update(DT); if (flag === 0) L.start?.(); G.gnuffo.enter(); G.wits.enter(); G.insane.enter();
  }
  /** Cambio reparto con la saracinesca. */
  goto(id: number, kind: '' | 'plain' | 'sky' = '', o: { flag?: number; card?: boolean; after?: () => void } = {}) {
    if (this.busy) return; if (o.flag === undefined && this.state === 'play' && !this.ending) id = via(G.level.id, id); this.busy = true; G.input.release(); if (G.player.state === 'alive') G.player.state = 'lock'; G.hud.shutter(true, kind); if (kind !== 'sky') G.audio.sfx('gate');
    setTimeout(() => {
      const up = () => setTimeout(() => { G.hud.shutter(false, kind); this.busy = false; }, kind === 'sky' ? 60 : 180), go = () => { if (this.state === 'title') this.state = 'play'; this.hideTitle(); this.load(id, o.flag ?? 0, o.card ?? true); o.after?.(); G.hud.show(true); };
      if (this.silent) { go(); up(); } else void this.behind('r' + id, go, { plain: kind !== '' }).then(up);
    }, 460);
  }
  /** Lavoro pesante a saracinesca chiusa: `build` monta la scena, poi si prepara e si misura, mentre sopra si monta un mobile. */
  async behind(what: string, build: () => void, o: { plain?: boolean; measure?: boolean; min?: number } = {}) {
    const first = what === 'titolo' ? 1.5 : 1, t0 = performance.now(), ld = o.plain ? null : this.loading, est = this.prep.guess(what, first), min = o.min ?? 1700; this.prepping = true;
    try { await ld?.open(Math.max(min / 1000, est)); build(); await this.prep.run(o.measure ?? true, (k) => ld?.set(0.12 + k * 0.88)); } catch (e) { console.error(e); } this.prepping = false; this.last = 0;
    const ms = performance.now() - t0; this.prep.learn(what, ms, first); if (ld) { if (ms < min) await new Promise((r) => setTimeout(r, min - ms)); await ld.close(); }
  }
  get transitioning() { return this.busy; }
  /** Schermata "Oggetto trovato!": luci, fanfara, braccia alzate. */
  found(title: string, sub: string, g: THREE.BufferGeometry | null, cb?: () => void) {
    const p = G.player; p.state = 'lock'; p.vel.set(0, 0, 0); p.setDisguise(false, true); p.pose = 'celebrate'; p.face = 0; G.haptics.play('hat'); G.audio.duck(2.2, 0.12); G.audio.sfx('fanfare'); G.hud.found(title, sub); G.cam.set({ dist: 7.2, pitch: 34, oy: 1.0, k: 5 }); G.fx.burstStars(p.pos.x, p.pos.y + 1.8, p.pos.z, 12);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(p.pos.x, p.pos.y + 4.4, p.pos.z); this.scene.add(beam); if (g) { this.foundM = mesh(g, false); this.foundM.position.set(p.pos.x, p.pos.y + 2.05, p.pos.z); this.scene.add(this.foundM); } const cam = G.level.baseCam; const hold = { dist: 7.2, pitch: 34, oy: 1.0, k: 5 }; G.level.zones.push({ r: [-9999, -9999, 9999, 9999], y0: -99, y1: 999, kind: 'cam', cam: hold });
    this.run(function* (this: void) { let t = 0; while (t < 2.5) { t += DT; if (G.game.foundM) { G.game.foundM.rotation.y += 0.05; } beam.rotation.y += 0.02; if (Math.random() < 0.12) G.fx.spark(p.pos.x, p.pos.y + 1.9, p.pos.z, 2); yield 0; if (t > 1.1 && (G.input.take('act') || G.input.take('jump') || G.input.take('use') || Math.hypot(G.input.x, G.input.z) > 0.5)) break; } G.level.zones = G.level.zones.filter((z) => z.cam !== hold); G.cam.set(cam); beam.removeFromParent(); beam.geometry.dispose(); (beam.material as THREE.Material).dispose(); G.game.foundOff(); G.hud.hideFound(); p.pose = 'run'; p.state = 'alive'; p.safe = 0.7; G.hud.refresh(); cb?.(); }, true);
  }
  private foundOff() { this.foundM?.removeFromParent(); this.foundM = null; G.hud?.hideFound(); }

  // ───────────── titolo ─────────────
  toTitle(before?: () => void) { if (this.busy) return; this.busy = true; G.hud.shutter(true); G.save.write(); setTimeout(() => { const go = () => { before?.(); this.title(); }, up = () => { G.hud.shutter(false); this.busy = false; }; if (this.silent) { go(); up(); } else void this.behind('titolo', go, { min: 1200 }).then(up); }, 480); }
  /** Primo avvio: il titolo è già montato sotto, qui si prepara la scheda video e si prendono le misure al dispositivo. */
  async warmUp() { this.busy = true; await this.behind('titolo', () => { warmMenu(); }, { min: 2400 }); G.hud.shutter(false); this.busy = false; }
  /** Il protagonista steso sul tappeto, inquadrato come nella schermata iniziale. */
  private bed() { const p = G.player, w = view.w > view.h; p.state = 'lock'; p.pose = 'sleep'; p.face = -0.5; p.pos.set(0.2, 0, 0.5); p.prev.copy(p.pos); G.level.baseCam = { dist: 8.4, pitch: 27, yaw: -0.32, ox: w ? -2.5 : 0, oy: w ? 0.9 : 1.9, fov: 36 }; G.cam.set(G.level.baseCam); G.cam.snap(p.pos); }
  /** Prologo e poi risveglio. `again`: rivisto dal menu, alla fine si torna al titolo senza toccare la partita. */
  intro(again = false) {
    if (this.busy) return; if (!again && (this.silent || this.noIntro || G.dev.on)) { this.wake(); return; } this.busy = true; this.hideTitle(); $('fade').classList.add('on');
    G.hud.shutter(true); G.audio.sfx('gate'); G.audio.music(null);
    setTimeout(() => {
      let play = () => { /* arriva da playIntro */ };
      void this.behind('prologo', () => { play = playIntro(() => this.strike(), (L) => { this.scene.add(L.root); this.last = 0; }, async () => { if (again) this.title(); else { this.load(1, 0, false); this.bed(); } await this.behind('risveglio', () => { /* già montato */ }, { plain: true }); this.busy = false; if (!again) this.wake(); }); }, { measure: false }).then(() => { G.hud.shutter(false); $('fade').classList.remove('on'); play(); });
    }, 460);
  }
  title() {
    const s = G.save.d, keep = { floor: s.floor, flag: s.flag }; this.state = 'title'; this.load(1, 0, false); s.floor = keep.floor; s.flag = keep.flag; G.save.write(); G.hud.show(false); this.bed();
    $('ui').querySelector('.title')?.remove(); const t = el('div', 'title', `<div class="logo">CLOSED!${insane() ? '<em>INSANE</em>' : ''}</div><h2>${T(G.dev.on ? 'Modalità sviluppatore' : insane() ? 'I mobili hanno smesso di fingere' : 'Fuga dall’Iperarredo')}</h2><div class="menu"></div><small>${G.dev.on ? T('Modalità sviluppatore attiva: non si muore e i progressi veri restano al sicuro.') : s.started ? (G.wits.greeting() || T('Resi finora: {n}. Valore residuo: {p}. Cappelli: {h}/8.', { n: s.deaths, p: G.regia.price(s.deaths), h: s.hats.length })) : insane() ? T('Un numeretto su due è esaurito. I palloni no. Partita separata: quella normale resta dov’è.') : T('Ti sei addormentato su un divano in esposizione. Il negozio ha chiuso. I mobili ti odiano da stamattina.')}</small><div class="brand">An ORENSO ® Production<span>v${VERSION} ${RELEASED}${s.flags['u.agg'] ? '<br>' + T('(aggiornata controvoglia)') : ''}</span></div>`), m = t.querySelector('.menu')!;
    const b = (l: string, f: () => void, c = '') => { const e = tap(el('button', c, T(l)), f); m.append(e); }; const go = (f: () => void) => { t.remove(); f(); };
    if (s.started) { b('Continua', () => go(() => this.goto(s.floor, '', { flag: s.flag }))); if (!G.dev.on) b('Nuova partita', () => { t.querySelector('h2')!.textContent = T('Sicuro? Perdi progressi e cappelli.'); m.innerHTML = ''; b('Ricomincia', () => go(() => { G.save.reset(); G.regia.forget(); this.intro(); })); b('Annulla', () => { this.title(); }, 'alt'); }, 'alt'); } else b('Gioca', () => go(() => this.intro()));
    if (viti() === 8) b('Reparto 0', () => go(() => this.goto(10)), 'zero'); titleEggs(t); if (!G.dev.on) b(insane() ? 'Modalità normale' : 'INSANE', () => { G.audio.sfx(insane() ? 'skip' : 'growl'); G.save.swap(); G.hud.refresh(); this.title(); }, insane() ? 'alt' : 'mad'); b('Menu', () => G.hud.menu(s.best > 1 ? 'reparti' : 'opzioni'), 'alt'); if (PC) b('Esci', () => { G.save.write(); PC!.quit(); }, 'alt'); const lg = el('div', 'langs'); lg.setAttribute('role', 'group'); lg.setAttribute('aria-label', T('Lingua')); for (const [id, n] of LANGS) { const e = tap(el('button', id === s.lang ? 'on' : '', n), () => { G.audio.sfx('skip'); this.setLang(id); }); e.setAttribute('aria-pressed', String(id === s.lang)); lg.append(e); } t.append(lg); $('ui').append(t);
  }
  /** Schermata finale: tessera fedeltà, valore residuo, aguzzino preferito, album dei ricordi. */
  endScreen(sold: number) {
    const s = G.save.d, t = Math.round(s.time), k = Object.entries(s.killers).sort((a, c) => c[1] - a[1])[0], v = el('div', 'veil'), mm = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('credits').hidden = true; G.hud.show(false); G.regia.saveAlbum();
    v.innerHTML = `<div class="end scroll"><h1>OPEN!</h1><p>${T('Il cartello si è girato e lei è fuori. Reso accettato entro 30 giorni, con lo scontrino.')} <b class="tier"></b>.</p><div class="stats"><div><b>${mm}</b>${T('Tempo totale')}</div><div><b>${s.deaths}</b>${T('Resi')}</div><div><b>${s.hats.length}/8</b>${T('Cappelli')}</div><div><b>${sold}</b>${T('Mobili venduti')}</div></div><div class="strip"></div><p>${T('Aguzzino preferito:')} <b class="foe"></b>. ${T('Valore finale:')} <b>${G.regia.price(s.deaths)}</b>${s.carried ? `. ${T('Portato in braccio:')} <b>${s.carried === 1 ? T('1 volta') : T('{n} volte', { n: s.carried })}</b>` : ''}.${G.save.has('g.free') ? ' ' + T('GNUFFO vive sul suo divano. Ha preso il posto buono.') : G.save.has('g.sold') ? ' ' + T('GNUFFO è stato venduto a un euro. Ha lasciato una recensione: una stella.') : ''}</p><div class="menu"></div></div>`; v.querySelector('.tier')!.textContent = tier(s.deaths).name; v.querySelector('.foe')!.textContent = k ? T(k[1] === 1 ? '{k} (1 volta)' : '{k} ({n} volte)', { k: T(k[0]), n: k[1] }) : T('nessuno, sospetto'); const st = v.querySelector('.strip')!; for (const p of G.regia.photos.slice(-7)) { const im = el('img') as HTMLImageElement; im.alt = p.cause; im.src = p.u; st.append(im); }
    const m = v.querySelector('.menu')!; const close = () => { v.remove(); this.popUI(); G.player.state = 'lock'; }; this.pushUI(() => {}); m.append(tap(el('button', '', T('Rigioca da capo')), () => { close(); const hats = s.hats, hat = s.hat, keep = Object.keys(s.flags).filter((k) => /^(v\.|u\.testa)/.test(k)); G.save.reset(); for (const k of keep) G.save.d.flags[k] = 1; G.regia.forget(); G.save.d.hats = hats; G.save.d.hat = hat; G.save.d.finished = true; G.save.write(); this.goto(1); }), tap(el('button', 'alt', T('Selezione reparti')), () => { close(); this.toTitle(); setTimeout(() => G.hud.menu('reparti'), 1100); }), tap(el('button', 'alt', T('Titolo')), () => { close(); this.toTitle(); })); $('ui').append(v);
  }
  /** Il finale vero: la lampadina, la consegna, il buio. */
  trueEnd() {
    const s = G.save.d, t = Math.round(s.time), v = el('div', 'veil'), mm = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; s.finished = true; s.floor = 10; s.flag = 0; G.save.write(); G.player.refreshLook(); G.hud.show(false); G.audio.sfx('youwin');
    v.innerHTML = `<div class="end scroll"><h1>${T('CONSEGNATO!')}</h1><p>${T('Era entrato per una lampadina. È uscito con tutto il negozio. I mobili la trovano una casa accogliente.')}</p><div class="stats"><div><b>${mm}</b>${T('Tempo totale')}</div><div><b>${s.deaths}</b>${T('Resi')}</div><div><b>${s.hats.length}/8</b>${T('Cappelli')}</div><div><b>${viti()}/8</b>${T('Viti avanzate')}</div></div><p><b>${T('Premio fedeltà: la brugola d’oro.')}</b> ${T('Fa le stesse cose di prima, ma con più disprezzo.')}</p><div class="menu"></div></div>`;
    const close = () => { v.remove(); this.popUI(); this.toTitle(); }; this.pushUI(() => {}); v.querySelector('.menu')!.append(tap(el('button', '', T('Titolo')), close)); $('ui').append(v);
  }
  hideTitle() { $('ui').querySelector('.title')?.remove(); }
  /** Il risveglio: si parte direttamente dall'inquadratura del titolo, senza caricamenti. */
  private wake() {
    this.state = 'play'; G.save.d.floor = 1; G.save.d.flag = 0; G.save.d.started = true; G.save.write(); G.level.baseCam = null; G.hud.show(true); G.hud.refresh(); G.player.refreshLook(); const p = G.player; G.audio.sfx('dark'); G.hud.flash('#000', 700); G.level.resetTraps();
    this.run(function* () { p.pose = 'sleep'; yield 0.7; G.audio.sfx('neon'); G.hud.flash('#fff', 250); yield 0.5; p.pose = 'celebrate'; p.face = 0; p.hero.squash = 1.3; G.audio.sfx('poof2'); G.hud.card('Piano 5 · Reparto 1', 'Showroom Soggiorno'); yield 0.7; p.pose = 'run'; p.state = 'alive'; G.hud.say('…pronto? C’è nessuno?', 2.6); }, true);
  }
}
export const floors = FLOORS; export { clamp, Level };
