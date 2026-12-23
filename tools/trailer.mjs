// Gira il trailer dal gioco vero, un fotogramma alla volta: niente è montato a mano, le scene succedono davvero.
//   node tools/trailer.mjs prova [scene]   → provini piccoli, un foglio per scena in /tmp/trailer
//   node tools/trailer.mjs gira [scene]    → 1920×1080, un file per scena
//   node tools/trailer.mjs suono           → musica ed effetti, dagli effetti annotati durante le riprese
//   node tools/trailer.mjs monta <file>    → unisce tutto
import { open, load } from './lib.mjs'; import fs from 'node:fs'; import { spawn, execFileSync } from 'node:child_process'; import { SCENE, FPS, BEAT } from './trailer-scene.mjs';
const [modo = 'prova', arg = ''] = process.argv.slice(2), DIR = '/tmp/trailer'; fs.mkdirSync(DIR, { recursive: true });
const pick = arg && modo !== 'monta' ? SCENE.filter((s) => arg.split(',').some((q) => q.split(':')[0] === s.n)) : SCENE, small = modo === 'prova';
// ogni scena dura un numero intero di fotogrammi e comincia esattamente sul battito
let at = 0; const cut = SCENE.map((s) => { const a = Math.round(at * BEAT * FPS); at += s.b; return { n: s.n, a, z: Math.round(at * BEAT * FPS) }; });
// node tools/trailer.mjs foto 07:0.9,16:2  → un fotogramma a grandezza piena
const foto = modo === 'foto' ? Object.fromEntries(arg.split(',').map((q) => q.split(':'))) : null;
if (modo === 'prova' || modo === 'gira' || foto) {
  for (const s of pick) {
    const c = cut.find((q) => q.n === s.n), N = small && s.prova ? Math.round(s.prova * FPS) : c.z - c.a, { b, p } = await open({ w: small ? 480 : 1920, h: small ? 270 : 1080 }); const T0 = Date.now();
    await p.addStyleTag({ content: '#hud,#btns,#bubble,#hint,#card,#stick,#touch,#fade,#shutter,#flash,#boss,.cine,#regia,#found,.title,#lens,#dialog,#reso{display:none!important} #tr{position:fixed;inset:0;z-index:99;pointer-events:none;overflow:hidden}' });
    await p.evaluate((ins) => { const G = __G; if (ins && !G.save.d.insane) G.save.swap(); const d = G.save.d; d.flags = { 'g.met': 1, 'g.dead': 1, 'u.agg': 1 }; d.gn = [1, 2]; d.skills = ['salto', 'mobile']; d.tool = false; G.cam.mul = 1; d.lang = 'it'; d.started = true; G.game.renderer.setPixelRatio(1); G.game.sun.shadow.mapSize.set(2048, 2048); G.game.sun.shadow.map?.dispose(); G.game.sun.shadow.map = null; const u = document.createElement('div'); u.id = 'tr'; document.getElementById('ui').parentElement.append(u); }, !!s.insane);
    // caso sempre uguale: il provino e la ripresa vera mostrano la stessa cosa
    await p.evaluate((q) => { let a = q; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, s.seme ?? 7);
    if (s.id) await load(p, s.id, s.flag ?? 0); else await p.evaluate(() => { const g = __G.game; g.frozen = true; g.silent = true; g.hideTitle(); });
    await p.addScriptTag({ content: `window.S = (${s.scena.toString()})(window.__G); window.CAP = ${JSON.stringify(s.cap ?? [])}; window.PRE = ${s.pre ?? 0};` });
    await p.evaluate(async () => {
      const G = __G, g = G.game; g.silent = false; window.LOG = []; window.fr = -1; G.audio.sfx = (n, v = 1) => { if (window.fr >= 0) LOG.push([window.fr, n, v]); }; G.audio.music = () => {}; G.input.update = () => {}; G.regia.say = () => {}; G.game.goto = () => { window.OVER = true; }; G.regia.nextT = 999; G.regia.wakeT = 999; G.haptics.play = () => {};
      await S.init?.(); let vt = 0;
      const one = (d) => { const I = G.input; for (const q of Object.keys(I.buf)) I.buf[q] = Math.max(0, I.buf[q] - d); I.x = I.z = 0; I.held.jump = false; const o = S.play?.(vt) ?? {}; if (o.x !== undefined) { const l = Math.hypot(o.x, o.z), m = o.raw ? 1 : l > 0.15 ? (o.slow ?? 1) / l : 0, y = G.cam.yaw, c = Math.cos(y), n = Math.sin(y), X = o.x * m, Z = o.z * m; I.x = X * c - Z * n; I.z = X * n + Z * c; } if (o.jump) { I.buf.jump = 0.1; I.held.jump = true; } if (o.act) I.buf.act = 0.1; if (o.power) I.buf.power = 0.1; g.step(d); vt += d; };
      window.NEXT = (draw) => { window.fr++; const t = window.fr / 30, k = S.rate?.(t) ?? 1; for (let i = 0; i < 2; i++) one(k / 60); if (S.cam) { const v = S.cam(t); if (v) { const c = (G.cam.cine ??= { p: G.player.pos.clone(), l: G.player.pos.clone(), fov: 40 }); c.p.set(v[0], v[1], v[2]); c.l.set(v[3], v[4], v[5]); c.fov = v[6]; } else G.cam.cine = null; }
        const U = document.getElementById('tr'); U.innerHTML = ''; for (const c of CAP) { const u = t - c.t; if (u < 0 || u > c.d) continue; const e = document.createElement('div'); e.className = 'tc ' + (c.k ?? ''); e.innerHTML = c.h; const i = Math.min(1, u / 0.16), o = Math.min(1, (c.d - u) / 0.1), pop = 1 + (1 - i) ** 2 * 0.5, room = () => (0.96 * innerWidth) / Math.max(1, e.offsetWidth); e.style.opacity = c.hold ? 1 : String(Math.min(i * 2, 1) * (c.end ? 1 : o)); e.style.left = (c.x ?? 50) + '%'; e.style.top = (c.y ?? 84) + '%'; U.append(e); e.style.transform = `translate(-50%,-50%) rotate(${(c.r ?? 0)}deg) scale(${Math.min(pop, Math.max(1, room()))})`; } S.over?.(t, U);
        if (draw) g.render(1, 1 / 30); else { G.player.render(1, 1 / 30); G.cam.update(1 / 30, G.player.hero.root.position, G.player.state === 'alive' ? G.player.vel.x : 0, G.player.state === 'alive' ? G.player.vel.z : 0, g.focus); } };
      window.fr = -1; const pre = Math.round(PRE * 30); const keep = S.over; S.over = null; const cp = CAP; window.CAP = []; for (let i = 0; i < pre; i++) NEXT(false); S.over = keep; window.CAP = cp; window.fr = -1; window.LOG = [];
    });
    const css = fs.readFileSync(new URL('./trailer.css', import.meta.url), 'utf8'); await p.addStyleTag({ content: css }); await p.evaluate(() => document.fonts.ready);
    if (foto) { const k = Math.round(+foto[s.n] * FPS); for (let i = 0; i <= k; i++) await p.evaluate((d) => NEXT(d), i === k); await p.screenshot({ path: `${DIR}/foto_${s.n}.jpg`, type: 'jpeg', quality: 88 }); await b.close(); continue; }
    const step = small ? 4 : 1, ff = small ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-video_track_timescale', '15360', `${DIR}/${s.n}.tmp.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }), shots = [];
    for (let i = 0; i < N; i++) { const draw = i % step === 0; await p.evaluate((d) => NEXT(d), draw); if (!draw) continue; const j = await p.screenshot({ type: 'jpeg', quality: small ? 70 : 93 }); if (ff) { if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r)); } else { const f = `${DIR}/_${String(shots.length).padStart(3, '0')}.jpg`; fs.writeFileSync(f, j); shots.push(f); } }
    fs.writeFileSync(`${DIR}/${s.n}.json`, JSON.stringify(await p.evaluate(() => LOG)));
    if (ff) { ff.stdin.end(); await new Promise((r, x) => ff.on('close', (k) => (k ? x(new Error('ffmpeg ' + k)) : r()))); fs.renameSync(`${DIR}/${s.n}.tmp.mp4`, `${DIR}/${s.n}.mp4`); } else { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${DIR}/_%03d.jpg`, '-vf', `scale=384:-1,tile=5x${Math.ceil(shots.length / 5)}`, '-frames:v', '1', `${DIR}/${s.n}.jpg`]); for (const f of shots) fs.unlinkSync(f); }
    console.log(s.n, N, 'fotogrammi', ((Date.now() - T0) / 1000).toFixed(0) + ' s', 'errori', p.errs.length); await b.close();
  }
}
if (modo === 'suono') { const { suono } = await import('./trailer-suono.mjs'); await suono(open, DIR, cut, at * BEAT, FPS); }
if (modo === 'monta') { const f = arg || `${DIR}/CLOSED trailer.mp4`; fs.writeFileSync(`${DIR}/lista.txt`, SCENE.map((s) => `file '${DIR}/${s.n}.mp4'`).join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${DIR}/lista.txt`, '-i', `${DIR}/suono.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', f]); console.log(f); }
