// Giocatore alle prime armi: cammina lungo il percorso senza schivare né aspettare nulla, ogni tanto si ferma a guardarsi intorno.
// Misura quanto è probabile arrivare vivi al numeretto successivo. node tools/primo.mjs <reparto> [vite per tratto] [tratti]
import { open, load } from './lib.mjs';
const [id = '1', lives = '30', secs = '4'] = process.argv.slice(2); const { b, p } = await open({ w: 320, h: 200, url: process.env.URL ?? 'http://localhost:5199/' });
for (let f = 0; f < +secs; f++) {
  await p.evaluate(() => { const s = __G.save.d; s.flags = {}; s.skills = ['salto']; }); await load(p, +id, f);
  console.log(`tratto ${f}→${f + 1}:`, await p.evaluate(async ([n, f]) => {
    const G = __G, P = G.player, L = G.level, R = L.route, fl = L.flags[f], nx = L.flags[f + 1]; let ok = 0; const why = {}; let tt = 0; G.input.update = () => {}; G.input.touch = true; if (!nx) return 'fine';
    let s0 = 0, bd = 1e9; R.forEach(([x, z], k) => { const d = Math.hypot(x - fl.sx, z - fl.sz); if (d < bd) { bd = d; s0 = k; } });
    for (let q = 0; q < n; q++) {
      G.save.d.flag = f; G.game.deathsHere = 0; for (const g of L.flags) g.active = g === fl; L.resetTraps(); G.regia.newLife(); P.place(fl.sx, fl.y, fl.sz, 0); let i = s0, t = 0, stop = 0, jumped = false;
      while (P.state === 'alive' && G.save.d.flag === f && t < 90) {
        const [x, z, a = ''] = R[Math.min(i, R.length - 1)], dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz); if (d < 0.5) { i++; jumped = false; if (Math.random() < 0.2) stop = Math.random() * 1.4; continue; }
        if (stop > 0) { stop -= 1 / 60; G.input.x = G.input.z = 0; } else { const y = G.cam.yaw ?? 0; G.input.x = dx / d; G.input.z = dz / d; void y; if (a.includes('j') && !jumped && P.onGround) { G.input.press('jump'); jumped = true; } }
        G.game.step(1 / 60); t += 1 / 60; if (t % 5 < 1 / 60) await new Promise((r) => setTimeout(r));
      }
      if (G.save.d.flag > f) { ok++; tt += t; } else { const k = P.state === 'dead' ? Object.entries(G.save.d.killers).sort()[0] && G.regia.killedBy : 'fermo a wp' + i; why[k] = (why[k] ?? 0) + 1; } while (P.state === 'dead') G.game.step(1 / 60);
    }
    return `${ok}/${n} vite arrivano, ${(tt / Math.max(1, ok)).toFixed(0)} s in media ${JSON.stringify(why)}`;
  }, [+lives, f]));
}
await b.close();
