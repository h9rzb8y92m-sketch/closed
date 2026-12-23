// Pulsante casetta: dal gioco al menu principale in ogni situazione, con la partita salvata, e ritorno con Continua.
import { open } from './lib.mjs';
const { b, p } = await open({ w: 667, h: 375, touch: true }); const S = (n) => p.screenshot({ path: `/tmp/c${n}.jpg`, type: 'jpeg', quality: 82 }); let bad = 0;
const st = () => p.evaluate(() => ({ state: __G.game.state, floor: __G.save.d.floor, flag: __G.save.d.flag, deaths: __G.save.d.deaths, dark: document.getElementById('fade').classList.contains('on'), ui: __G.game.inUI, title: !!document.querySelector('.title'), saved: JSON.parse(localStorage.getItem('closed.save.v2') ?? 'null')?.floor }));
const go = async (name, floor, flag, prep) => {
  await p.evaluate(([floor, flag]) => { const G = __G, d = G.save.d; Object.assign(d, { started: true, best: 8, deaths: 12, tool: true, skills: ['salto', 'smonta', 'mobile'] }); d.flags = {}; G.game.hideTitle(); G.game.state = 'play'; G.game.load(floor, flag, false); G.hud.show(true); }, [floor, flag]); await p.waitForTimeout(500);
  if (prep) await p.evaluate(prep); await p.waitForTimeout(60); await p.locator('#homeBtn').tap(); await p.waitForSelector('.ask', { timeout: 5000 }).catch(() => { bad++; console.log('NIENTE CONFERMA', name); }); if (name === 'normale') await S(0);
  await p.locator('.ask button').first().tap(); await p.waitForFunction(() => !!document.querySelector('.title') && !__G.game.transitioning, null, { timeout: 30000 }); await p.waitForTimeout(500); const a = await st(), want = floor, dev = await p.evaluate(() => __G.dev.on); // in modalità sviluppatore il salvataggio vero non si tocca
 
  const ok = a.state === 'title' && a.floor === want && a.flag === flag && !a.dark && !a.ui && (a.saved === want || dev); if (!ok) bad++; console.log(ok ? 'ok ' : 'NO ', name, JSON.stringify(a));
};
await go('normale', 5, 3); await S(1); await p.locator('.title .menu button').first().tap(); await p.waitForFunction(() => __G.game.state === 'play' && !__G.game.transitioning && __G.level.id === 5, null, { timeout: 30000 }); console.log('continua →', JSON.stringify(await st()));
await go('morto', 2, 1, () => { __G.player.safe = 0; __G.player.sheltered = false; __G.player.kill('squash', 'Prova'); __G.player.deadT = 0.6; });
await go('durante una scena', 1, 7, () => { __G.game.run(function* () { __G.player.state = 'lock'; yield 5; __G.player.state = 'alive'; }, true); });
await go('oggetto trovato', 3, 2, () => { __G.game.found('Hai trovato: {n}!', 'prova', null); });
await go('boss', 8, 4, () => { const B = __G.level.bossRef; __G.player.place(B.cx, 8, B.cz + 4, 0); });
await go('svendita finale', 9, 0);
await p.evaluate(() => __G.dev.enable()); await go('modalità sviluppatore', 6, 2).catch((e) => { bad++; console.log('dev', e.message.slice(0, 200)); });
// resto qui, e verticale
await p.evaluate(() => { __G.dev.disable?.(); }); await p.setViewportSize({ width: 390, height: 800 }); await p.evaluate(() => { const G = __G; G.game.hideTitle(); G.game.state = 'play'; G.game.load(1, 0, false); G.hud.show(true); G.save.d.flags = {}; }); await p.waitForTimeout(700); await S(2); await p.locator('#homeBtn').tap(); await p.waitForSelector('.ask'); await S(3); await p.locator('.ask .alt').tap(); await p.waitForTimeout(200); const r = await st(); if (r.state !== 'play' || r.ui) bad++; console.log('resto qui →', JSON.stringify(r)); console.log(bad ? `PROBLEMI: ${bad}` : 'tutto a posto', 'errori', p.errs.length); await b.close();
