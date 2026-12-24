import { createRequire } from 'module';
// Playwright serve solo al collaudo: npm i -D playwright && npx playwright install chromium
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/npm-tools/node_modules/')('playwright'); }
export const chromium = pw.chromium ?? pw.default.chromium;
export async function open({ w = 1280, h = 640, touch = false, url = 'http://localhost:5199/', dsf = 1, log = true, intro = false, /** dettagli grafici: senza scheda video il gioco sceglierebbe sempre quelli ridotti */ det = 'alta' } = {}) {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dsf, locale: 'it-IT' });
  const p = await c.newPage(); p.errs = []; await p.addInitScript((q) => { try { if (q && !localStorage.getItem('closed.dettagli')) localStorage.setItem('closed.dettagli', JSON.stringify({ choice: q })); } catch { /* niente */ } }, det);
  p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall|GL Driver|AudioContext/.test(m.text())) { p.errs.push(m.text().slice(0, 400)); if (log) console.log('[' + m.type() + ']', m.text().slice(0, 400)); } }); p.on('pageerror', (e) => { p.errs.push(e.message); console.log('[ERR]', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); });
  await p.goto(url); await p.waitForFunction('window.__G && window.__G.level', null, { timeout: 60000 }); await p.evaluate((q) => { __G.game.noIntro = !q; }, intro); return { b, p };
}
/** Carica un reparto senza transizioni e ferma il loop di disegno. */
export const load = (p, id, flag = 0) => p.evaluate(([id, flag]) => { const G = window.__G, g = G.game; g.frozen = true; g.silent = true; g.hideTitle(); g.state = 'play'; g.load(id, flag, false); G.hud.show(true); }, [id, flag]);
/** Fotografa un punto del reparto: teletrasporta, avanza n passi, disegna un solo fotogramma. */
export async function shoot(p, out, { x, z, y = null, steps = 40, god = true, cam = null, face = null } = {}) {
  await p.evaluate(([x, z, y, steps, god, cam, face]) => { const G = window.__G, P = G.player; P.god = god; if (x !== undefined && x !== null) { const yy = y ?? Math.max(0, G.level.floorAt(x, z, 60)); P.place(x, yy, z, face ?? 0); } for (let i = 0; i < steps; i++) { G.input.x = G.input.z = 0; G.game.step(1 / 60); G.cam.update(1 / 20, P.pos, 0, 0, G.game.focus); } if (cam) { G.cam.cam.position.set(...cam.p); G.cam.cam.lookAt(...cam.t); G.cam.cam.updateMatrixWorld(); P.render(1); G.game.renderer.render(G.game.scene, G.cam.cam); } else G.game.render(1, 0.0001); }, [x, z, y, steps, god, cam, face]);
  await p.screenshot({ path: out, type: 'jpeg', quality: 80 });
}
