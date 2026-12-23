// "Ci dia un giudizio!": totem di gradimento truccato. Si può mentire (facile) o dire la verità (il pulsante scappa).
import * as THREE from 'three';
import { G } from '../core/ctx';
import { rand, pick } from '../core/util';
import { C, F } from '../graphics/MeshFactory';
import { mesh } from '../graphics/Shape';
import { T } from '../core/i18n';
import { $, el } from './HUD';

let tiles: string[] | null = null;
/** Miniature dei mobili per il test "non sono un mobile", più il protagonista. */
function thumbs() {
  if (tiles) return tiles; const r = G.game.renderer, S = 128, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30), out = document.createElement('canvas'); out.width = out.height = S; const c = out.getContext('2d')!, size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha();
  sc.add(new THREE.HemisphereLight(0xffffff, 0xc0b0a0, 2)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(-2, 4, 3); sc.add(d); r.setPixelRatio(1); r.setSize(S, S, false); r.setClearColor(0xd9ecf2, 1); const box = new THREE.Box3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const snap = (o: THREE.Object3D) => { box.setFromObject(o).getCenter(v); const k = box.getSize(w).length(); cam.position.set(v.x + k * 0.5, v.y + k * 0.75, v.z + k * 1.55); cam.lookAt(v); sc.add(o); r.render(sc, cam); c.drawImage(r.domElement, 0, 0, S, S); sc.remove(o); return out.toDataURL('image/jpeg', 0.8); };
  const h = G.player.hero.root, par = h.parent, p0 = h.position.clone(), vis = h.visible; h.visible = true; h.position.set(0, 0, 0); h.updateMatrixWorld(true); tiles = [snap(h)]; h.position.copy(p0); h.visible = vis; par?.add(h); tiles.push(...[F.nightstand(C.white, C.teal), F.stool(C.yellow), F.lampFull(C.red), F.armchair(C.yellow), F.chair(C.woodL, C.red), F.gnome(), F.toilet(), F.plant(0)].map((g) => snap(mesh(g, false))));
  r.setClearColor(col, al); r.setPixelRatio(pr); r.setSize(size.x, size.y, false); G.game.render(0); return tiles;
}

type Step = { q: string; build: (box: HTMLElement, next: (reply: string, honest?: boolean) => void) => void };
const btn = (box: HTMLElement, t: string, f: () => void, cls = '') => { const e = el('button', cls); e.textContent = T(t); e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); f(); }); box.append(e); return e; };
const STEPS: Record<string, Step> = {
  stelle: { q: 'Quante stelle merita questo negozio?', build: (box, next) => {
    const w = el('div', 'stars'), s: HTMLElement[] = []; box.append(w); let busy = false;
    for (let i = 0; i < 5; i++) s.push(btn(w, '★', () => { if (busy) return; busy = true; s.forEach((e, k) => e.classList.toggle('on', k <= i)); G.audio.sfx('blip'); if (i === 4) { setTimeout(() => next('Cinque stelle! Lei mente benissimo.'), 700); return; } let k = i; const id = setInterval(() => { s[++k].classList.add('on'); G.audio.sfx('coin'); if (k === 4) { clearInterval(id); setTimeout(() => next(T('Ha scelto {n}. Abbiamo corretto in 5.', { n: i + 1 })), 700); } }, 260); }));
  } },
  servizio: { q: 'Come valuta il comportamento dei nostri mobili?', build: (box, next) => {
    btn(box, 'Ottimo', () => next('Lo riferiremo. Rideranno.')); btn(box, 'Eccellente', () => next('Servile. Ci piace.')); let k = 5; const e = btn(box, 'Mi odiano', () => { if (k-- > 0) { G.audio.sfx(k ? 'giggle' : 'boing'); e.style.translate = `${rand(-130, 130)}px ${rand(-120, 60)}px`; e.style.rotate = rand(-20, 20) + 'deg'; if (k === 2) e.textContent = T('Lasciami stare'); if (k === 0) { e.textContent = T('Uffa. E va bene.'); e.style.translate = e.style.rotate = ''; } return; } next('Sincero. Il suo nome è stato cerchiato in rosso.', true); }, 'run');
  } },
  colpa: { q: 'Da 0 a 10, quanto è colpa sua?', build: (box, next) => {
    const r = el('input') as HTMLInputElement, o = el('output'); r.type = 'range'; r.min = '0'; r.max = '100'; r.value = '100'; r.setAttribute('aria-label', T('Colpa')); const show = () => { o.textContent = String(Math.round(+r.value / 10)); }; show(); r.addEventListener('input', show); r.addEventListener('pointerdown', (e) => e.stopPropagation()); box.append(o, r);
    const id = setInterval(() => { if (!r.isConnected) { clearInterval(id); return; } r.value = String(Math.min(100, +r.value + 3.4)); show(); }, 40); btn(box, 'Conferma', () => { const v = Math.round(+r.value / 10); clearInterval(id); next(v > 5 ? T('{v} su 10. Ammettere è il primo passo.', { v }) : T('Solo {v}? Il cursore ha i lividi.', { v }), v <= 5); });
  } },
  umano: { q: 'Dimostri di non essere un mobile: selezioni l’oggetto inutile.', build: (box, next) => {
    const g = el('div', 'grid'), Q = thumbs().map((u, i) => ({ u, i })).sort(() => Math.random() - 0.5); box.append(g); let err = 0; for (const t of Q) { const e = el('button', '', `<img alt="" src="${t.u}">`); e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (t.i === 0) { e.classList.add('ok'); next(err ? 'Finalmente. Ci ha messo un po’.' : 'Esatto. Si è riconosciuto subito.', !err); return; } err++; e.classList.add('bad'); G.audio.sfx('hitwall'); G.hud.say(pick(['Quello serve a qualcosa.', 'Quello ha una funzione. Riprovi.', 'Offensivo. Quello è un pezzo da 89 €.']), 1.6); }); g.append(e); }
  } },
  vivo: { q: 'Tenga premuto per dimostrare di essere vivo.', build: (box, next) => {
    let v = 0, down = false, mean = 1 + ((Math.random() * 2) | 0), last = performance.now(); const e = el('button', 'hold', `<i></i><span>${T('Tieni premuto')}</span>`), bar = e.firstElementChild as HTMLElement; box.append(e); e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); down = true; }); const up = () => (down = false); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const f = (t: number) => { if (!e.isConnected) { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); return; } requestAnimationFrame(f); const dt = Math.min(0.05, (t - last) / 1000); last = t; v = down ? v + dt * (v > 0.9 ? 0.06 : 0.55) : Math.max(0, v - dt * 1.6); if (v > 0.985 && mean > 0) { mean--; v = 0.3; G.audio.sfx('youlose', 0.6); e.lastElementChild!.textContent = T('Ops. Continui'); } bar.style.width = Math.min(1, v) * 100 + '%'; if (v >= 1) { v = -99; next('Battito rilevato. Per ora.', true); } }; requestAnimationFrame(f);
  } },
  amico: { q: 'Consiglierebbe questo negozio a un amico?', build: (box, next) => { btn(box, 'Sì, a uno che odio', () => next('Lo aspettiamo. Dica pure il nome.', true)); btn(box, 'Non ho amici', () => next('Confermato. Avevamo controllato.')); btn(box, 'Certo!', () => next('Bugia rilevata. Punteggio aumentato.')); } },
};
export const SETS: Record<string, string[]> = { a: ['stelle', 'servizio', 'umano'], b: ['colpa', 'amico', 'vivo'], c: ['servizio', 'umano', 'colpa'] };

export function openSurvey(set: string, done?: () => void) {
  const veil = el('div', 'veil'), box = el('div', 'survey', `<header><b>${T('CI DIA UN GIUDIZIO!')}</b><span></span></header><div class="time"><i></i></div><h3></h3><div class="ans"></div>`), S = SETS[set] ?? SETS.a; veil.append(box); $('ui').append(veil); let i = -1, honest = 0, over = false, left = 14, timer = 0, lock = false;
  const n = box.querySelector('header span')!, h = box.querySelector('h3')!, ans = box.querySelector<HTMLElement>('.ans')!, bar = box.querySelector<HTMLElement>('.time i')!;
  const close = () => { if (over) return; over = true; clearInterval(timer); veil.remove(); G.audio.resumeTheme(); G.game.popUI(); if (i < S.length) { G.hud.say('Sondaggio abbandonato. Prenderemo il silenzio per entusiasmo.', 3); G.regia.grudge(0.35, 2); } done?.(); };
  const reply = (t: string, ok = false) => { if (lock) return; lock = true; if (ok) honest++; G.audio.sfx(ok ? 'item' : 'skip'); h.textContent = T(t); ans.innerHTML = ''; bar.style.width = '0'; setTimeout(step, 1700); };
  const step = () => {
    if (over) return; lock = false; left = 14; ans.innerHTML = ''; if (++i < S.length) { const q = STEPS[S[i]]; n.textContent = T('Domanda {i} di {n}', { i: i + 1, n: S.length }); h.textContent = T(q.q); q.build(ans, reply); return; }
    const good = honest >= 2; n.textContent = T('Fatto'); h.textContent = T('Soddisfazione del cliente: 100%'); G.audio.sfx('youwin'); const p = el('p'); p.textContent = T(good ? 'Tanta sincerità ha spiazzato i mobili. Per tre resi saranno quasi gentili. Quasi.' : 'Le sue risposte sono state lette ad alta voce ai mobili. L’hanno presa male.'); G.regia.grudge(good ? -0.6 : 0.4, 3); ans.append(p); btn(ans, 'Grazie, credo', close); lock = true;
  };
  timer = window.setInterval(() => { if (lock || over) return; left -= 0.1; bar.style.width = Math.max(0, left / 14) * 100 + '%'; if (left <= 0) reply('Tempo scaduto. Prenderemo il silenzio per entusiasmo.'); }, 100);
  veil.addEventListener('pointerdown', (e) => e.stopPropagation()); G.game.pushUI(close); G.audio.sfx('select'); G.audio.music('arcade'); step();
}
