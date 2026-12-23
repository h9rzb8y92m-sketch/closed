// node tools/look.mjs <reparto> "x,z x,z ..." [prefisso] [w h]
import { open, load, shoot } from './lib.mjs';
const [id, pts, pre = 'l', w = 1280, h = 640] = process.argv.slice(2);
const { b, p } = await open({ w: +w, h: +h }); await load(p, +id);
let i = 0; for (const q of pts.trim().split(/\s+/)) { const [x, z, y] = q.split(',').map(Number); await shoot(p, `/tmp/${pre}${i++}.jpg`, { x, z, y: Number.isFinite(y) ? y : null }); }
console.log(await p.evaluate(() => { const r = window.__G.game.renderer.info; return `calls ${r.render.calls} tris ${r.render.triangles} geos ${r.memory.geometries} traps ${window.__G.level.traps.length} solids ${window.__G.level.solids.length}`; })); await b.close();
