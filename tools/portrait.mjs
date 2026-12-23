// Schermate in verticale + schermata finale + cerimonia del cappello
import { open, load, shoot } from './lib.mjs';
const { b, p } = await open({ w: 402, h: 800, touch: false, dsf: 1.5 }); const S = async (n) => { await p.waitForTimeout(400); await p.screenshot({ path: `/tmp/p_${n}.jpg`, type: 'jpeg', quality: 80 }); };
await p.waitForTimeout(1200); await S('0'); await load(p, 1); await shoot(p, '/tmp/p_1.jpg', { x: 8, z: 0 });
await load(p, 8, 3); await p.evaluate(() => { const s = __G.save.d; s.tool = true; s.skills = ['salto', 'smonta', 'mobile']; __G.hud.refresh(); }); await shoot(p, '/tmp/p_2.jpg', { x: 0, z: -72, steps: 300 });
await p.evaluate(() => { __G.game.endScreen(127); }); await p.waitForTimeout(1500); await S('3');
await b.close();
