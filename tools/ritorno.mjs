// Dopo una morte ogni trappola deve tornare intera: niente pezzi invisibili ma solidi, né visibili ma vuoti.
// Fa scattare ogni trappola, la interrompe a metà in momenti diversi (come fa una morte) e confronta con com'era. node tools/ritorno.mjs [reparti|all] [giri]
import { open, load } from './lib.mjs';
const [which = 'all', rep = '14'] = process.argv.slice(2), { b, p } = await open({ w: 320, h: 180 }); let tot = 0;
const ids = which === 'all' ? await p.evaluate(() => __FLOORS.filter((i) => i < 90)) : which.split(',').map(Number);
for (const id of ids) {
  await p.evaluate(() => { const s = __G.save.d; s.flags = { 'g.met': 1, 'g.dead': 1, '8.finta': 1 }; s.tool = true; s.skills = ['salto', 'mobile']; }); await load(p, id, 0);
  const r = await p.evaluate((rep) => {
    const G = __G, L = G.level, P = G.player, bad = new Map(); P.god = true; L.resetTraps();
    const look = (t) => { const o = []; t.root.traverse((q) => { if (q !== t.root) o.push([q.visible, q.scale.x > 0.02 && q.scale.y > 0.02, +q.position.y.toFixed(2)]); }); return { o, s: t.sol.map((s) => [s.on, +s.y1.toFixed(2)]), k: t.root.scale.x > 0.02 }; };
    const base = L.traps.map((t) => { t.reset(); return look(t); });
    L.traps.forEach((t, i) => { if (t.dead) return; for (let k = 0; k < rep; k++) { L.resetTraps(); t.evil = true; const n = 6 + Math.floor((k / rep) * 260); for (let s = 0; s < n; s++) { if (s % 3 === 0) { P.pos.set(t.x + Math.sin(k) * 0.3, t.y + 0.01, t.z + Math.cos(k) * 0.3); P.state = 'alive'; P.onGround = true; P.ground = t.sol[0] ?? null; } G.game.stop = 0; G.game.step(1 / 60); } P.state = 'alive';
      L.resetTraps(); const a = look(t), c = base[i], e = []; a.o.forEach((q, j) => { const w = c.o[j]; if (!w) return; if (t.constructor.name !== 'Escalator' && q[0] !== w[0]) e.push(`pezzo ${j} ${q[0] ? 'visibile' : 'INVISIBILE'}`); if (q[1] !== w[1]) e.push(`pezzo ${j} schiacciato`); if (t.constructor.name !== 'Escalator' && Math.abs(q[2] - w[2]) > 0.4) e.push(`pezzo ${j} spostato di ${(q[2] - w[2]).toFixed(1)}`); }); a.s.forEach((q, j) => { if (c.s[j] && q[0] !== c.s[j][0]) e.push('collisione ' + (q[0] ? 'accesa' : 'SPENTA')); if (c.s[j] && Math.abs(q[1] - c.s[j][1]) > 0.3) e.push('collisione ad altra quota'); }); if (a.k !== c.k) e.push('radice schiacciata'); if (e.length) { const key = t.constructor.name + ': ' + e[0].replace(/\d+/, 'n'); bad.set(key, (bad.get(key) ?? 0) + 1); } } });
    return [...bad.entries()];
  }, +rep); tot += r.length; console.log(`Reparto ${id}:`, r.length ? r.map(([k, n]) => `${k} (${n})`).join(' · ') : 'tutto torna al suo posto');
}
console.log(tot ? `DA CORREGGERE: ${tot}` : 'a posto'); await b.close();
