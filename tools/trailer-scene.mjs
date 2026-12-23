// Il copione: ogni scena dura `b` battiti a 128 al minuto (64 battiti = 30 secondi esatti).
//   pre  = secondi giocati prima di accendere la camera · rate = velocità · cam = inquadratura propria · cap = scritte (t, durata d, testo h, stile k)
//   scena = funzione che gira dentro la pagina: init() prepara, play(t) guida il personaggio con i comandi veri
export const FPS = 30, BEAT = 60 / 128; const B = (n) => n * BEAT;
const prologo = (G) => ({ init: async () => { const { playIntro } = await import('/src/core/Intro.ts'); G.game.state = 'intro'; playIntro(() => { G.level?.dispose?.(); }, (L) => { G.game.scene.add(L.root); G.level = L; }, () => {})(); } });
const K = 1.22;
export const SCENE = [
  { n: '01', b: 4, pre: 1.35, scena: prologo, cap: [{ t: 0.1, d: 1.7, h: 'Gli serviva solo una lampadina.' }] },
  { n: '02', b: 4, pre: 5.25, scena: prologo, cap: [{ t: 0.85, d: 1.03, h: '“Cinque minuti e vado.”' }] },
  { n: '03', b: 4, pre: 8.0, scena: prologo, cap: [{ t: 0.1, d: 0.95, h: 'Ore 21:00. Il negozio chiude.' }] },
  { n: '04', b: 4, pre: 13.05, scena: prologo, cap: [{ t: 0.12, d: 1.7, h: 'Finalmente.', k: 'voce' }] },
  { n: '05', b: 2, id: 1, pre: 1.45, cap: [{ t: 0, d: 0.94, h: 'OGNI MOBILE', k: 'cart grande', y: 87, r: -2, end: 1 }],
    scena: (G) => ({ init: () => { G.cam.mul = 0.74; G.player.place(12, 2, -11.9, Math.PI / 2); for (const t of G.level.traps) if (t.name === 'Libreria KROLLA') { t.evil = true; t.odds = 1; } G.cam.snap(G.player.pos); }, play: () => (G.player.pos.x < 18.1 ? { x: 1, z: 0 } : {}) }) },
  { n: '06', b: 2, id: 7, pre: 0.2, cap: [{ t: 0, d: 0.94, h: 'LO ODIA', k: 'cart grande', y: 87, r: 2, end: 1 }],
    scena: (G) => ({ init: () => { G.cam.mul = 0.74; G.player.place(-29, 0, -5.6, Math.PI / 2); G.player.safe = 0; G.cam.snap(G.player.pos); }, play: () => ({ x: 1, z: 0 }) }) },
  { n: '07', b: 4, id: 1, pre: 0.75, cap: [{ t: 0.55, d: 0.62, h: 'SCAPPI!', k: 'voce grande', y: 20 }],
    scena: (G) => ({ init: () => { G.cam.mul = 0.72; G.player.place(10.5 * 1.22, 0, 12 * 1.22, Math.PI / 2); G.cam.snap(G.player.pos); }, play: () => (G.player.pos.x < 15.4 * 1.22 - 0.1 ? { x: 1, z: 0 } : {}) }) },
  { n: '08', b: 8, id: 22, flag: 2, pre: 13.1, cap: [{ t: 1.15, d: 1.15, h: 'Congratulazioni, cliente. È stato bellissi—', k: 'voce', y: 13 }], scena: (G) => ({ play: (t) => G.level.pilot(t) }) },
  { n: '09', b: 4, id: 21, flag: 2, pre: 1.2, cap: [{ t: 0.1, d: 0.7, h: 'Passano solo i moduli.', y: 88 }, { t: 0.9, d: 0.97, h: 'Fatto.', y: 88, k: 'voce' }],
    scena: (G) => ({ init: () => { G.cam.mul = 0.78; G.player.place(18.9, 0, 10.1, -Math.PI / 2); G.cam.snap(G.player.pos); }, play: () => { const P = G.player; return P.flat > 0 ? { x: 8 - P.pos.x, z: 10.1 - P.pos.z } : P.pos.x > 16.1 ? { x: -1, z: 0 } : {}; } }) },
  { n: '10', b: 8, id: 26, pre: 6.3, rate: 1.2, cap: [{ t: 0.1, d: 2.3, h: 'Capienza: quattro persone, o un orso.', y: 90 }, { t: 2.6, d: 1.15, h: 'Hanno votato.', k: 'voce', y: 90 }], scena: (G) => ({ init: () => { G.cam.mul = 0.8; }, rate: () => 1.2, play: (t) => G.level.pilot(t) }) },
  { n: '11', b: 4, id: 25, pre: 4.75, cap: [{ t: 0.35, d: 1.5, h: 'Quattro clienti. Così se ne possono sprecare tre.', k: 'nero', y: 93 }], scena: (G) => ({ init: () => { G.cam.mul = 0.86; }, play: (t) => G.level.pilot(t) }) },
  { n: '12', b: 2, id: 3, insane: 1, pre: 1.45, cap: [{ t: 0, d: 0.94, h: 'INSANE', k: 'folle', y: 24, r: -4, end: 1 }],
    scena: (G) => ({ init: () => { G.cam.mul = 0.7; G.player.place(34, 0, 1.6, Math.PI / 2); G.player.safe = 0; for (const t of G.level.traps) if (t.name === 'Martello PENDOLJ') { t.evil = true; t.odds = 1; } G.cam.snap(G.player.pos); }, play: () => ({ x: 1, z: 0 }) }) },
  { n: '13', b: 2, id: 7, insane: 1, pre: 1.85, scena: (G) => ({ init: () => { G.cam.mul = 0.78; G.player.place(17, 0, 0, Math.PI / 2); G.player.safe = 0; G.insane.rain = 14; G.insane.ev = { id: 'pioggia', t: 0, T: 5.5, a: 1 }; G.cam.snap(G.player.pos); }, play: () => ({ x: 1, z: 0 }) }) },
  { n: '14', b: 2, id: 7, insane: 1, pre: 0.35, scena: (G) => ({ init: () => { G.cam.mul = 0.8; G.player.place(9.4, 0, -10.5, Math.PI / 2); G.player.safe = 0; G.cam.snap(G.player.pos); }, play: () => ({ x: 1, z: 0 }) }) },
  { n: '15', b: 2, id: 1, insane: 1, pre: 1.35, scena: (G) => ({ init: () => { G.cam.mul = 0.74; G.player.place(-11, 3.5, -36.5, Math.PI); G.player.safe = 0; G.cam.snap(G.player.pos); }, play: () => ({ x: 0, z: -1 }) }) },
  { n: '16', b: 8, titolo: 1, scena: (G) => ({ init: () => { G.game.title(); },
    // l'insegna è appesa a due chiodi. Poi a uno.
    over: (t, U) => { const B = 60 / 128, e = document.createElement('div'), a = Math.max(0, t - 5 * B), sw = a <= 0 ? 0 : 13 - Math.exp(-a * 2.6) * Math.cos(a * 10) * 13, i = Math.min(1, t / 0.14); e.className = 'tc logo'; e.textContent = 'CLOSED!'; e.style.cssText = `left:5%;top:10%;opacity:${Math.min(1, t * 20)};transform-origin:3% 8%;transform:rotate(${-4 + sw}deg) scale(${1 + (1 - i) ** 2 * 0.9})`; { const g = document.createElement('div'); g.style.cssText = 'position:absolute;inset:0;background:linear-gradient(75deg,#000b 8%,#0000 58%)'; U.append(g); } U.append(e);
      const w = (h, k, t0, x, y) => { if (t < t0) return; const d = document.createElement('div'), q = Math.min(1, (t - t0) / 0.18); d.className = 'tc ' + k; d.innerHTML = h; d.style.cssText = `left:${x}%;top:${y}%;opacity:${q};transform:translate(0,${(1 - q) * 24}px)`; U.append(d); }; w('Fuga dall’Iperarredo', 'sotto', 2 * B, 5.4, 64); w('iPhone, iPad, Android, Windows', 'firma', 3 * B, 5.5, 74); w('An ORENSO ® Production', 'firma', 4 * B, 5.5, 89); if (Math.abs(t - 0.02) < 0.017) window.LOG.push([window.fr, 'slam', 1]); if (Math.abs(a - 0.017) < 0.017) window.LOG.push([window.fr, 'creak', 1], [window.fr + 4, 'bonk', 1]); } }) },
];
