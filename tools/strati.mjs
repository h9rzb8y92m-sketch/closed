// Superfici orizzontali quasi alla stessa quota: sono quelle che sfarfallano o si compenetrano. Guarda ogni reparto dall'alto, cella per cella.
// Uso: node tools/strati.mjs [reparti] [millimetri]
import { open, load } from './lib.mjs';
const ids = (process.argv[2] ?? '1,2,3,4,5,6,7,8,21,22,23,24,25,26').split(',').map(Number), MM = +(process.argv[3] ?? 7), { b, p } = await open({ w: 640, h: 360 }); let tot = 0;
for (const id of ids) {
  await load(p, id, 0); const out = await p.evaluate(([MM]) => {
    const L = __G.level, S = 0.1, grid = new Map(), V = __G.player.pos.constructor, A = new V(), B = new V(), C = new V(), nm = new Map(); for (const t of L.traps) { t.root.visible = !t.hidden; t.root.traverse((o) => nm.set(o, t.name)); }
    L.root.updateMatrixWorld(true); L.root.traverse((o) => {
      if (!o.isMesh || !o.geometry.attributes.position) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const M = o.material; if (M.transparent && M.opacity === 0) return; const g = o.geometry, P = g.attributes.position, K = g.attributes.color, I = g.index, n = I ? I.count : P.count;
      for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, c = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; A.fromBufferAttribute(P, a).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(P, c).applyMatrix4(o.matrixWorld); C.fromBufferAttribute(P, d).applyMatrix4(o.matrixWorld);
        const D = (B.x - A.x) * (C.z - A.z) - (B.z - A.z) * (C.x - A.x), ar = Math.abs(D); if (ar < 2e-4 || D > 0) continue; const hy = Math.max(A.y, B.y, C.y) - Math.min(A.y, B.y, C.y), w = Math.max(Math.abs(A.x - B.x), Math.abs(B.x - C.x), Math.abs(A.z - B.z), Math.abs(B.z - C.z), Math.abs(A.x - C.x), Math.abs(A.z - C.z)); if (hy > w * 0.12) continue;
        const col = K ? [K.getX(a), K.getY(a), K.getZ(a)] : [M.color?.r ?? 1, M.color?.g ?? 1, M.color?.b ?? 1]; const x0 = Math.ceil(Math.min(A.x, B.x, C.x) / S - 0.5), x1 = Math.floor(Math.max(A.x, B.x, C.x) / S - 0.5), z0 = Math.ceil(Math.min(A.z, B.z, C.z) / S - 0.5), z1 = Math.floor(Math.max(A.z, B.z, C.z) / S - 0.5); if ((x1 - x0) * (z1 - z0) > 4e5) continue;
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const X = (x + 0.5) * S, Z = (z + 0.5) * S, u = ((X - A.x) * (C.z - A.z) - (Z - A.z) * (C.x - A.x)) / D, v = ((B.x - A.x) * (Z - A.z) - (B.z - A.z) * (X - A.x)) / D; if (u < 0 || v < 0 || u + v > 1) continue; const k = x + ',' + z; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push([A.y + (B.y - A.y) * u + (C.y - A.y) * v, col, nm.get(o) ?? (o.geometry.attributes.position.count > 3000 ? 'pavimento' : 'arredo'), Math.sign(1)]); } }
    });
    const bad = new Map(); for (const [k, l] of grid) { l.sort((a, c) => c[0] - a[0]); for (let i = 0; i + 1 < l.length && i < 6; i++) { if (i && l[i - 1][0] - l[i][0] < 1.6 && l[i - 1][0] - l[i][0] > 0.05) break; const d = (l[i][0] - l[i + 1][0]) * 1000; if (d > MM) { continue; } const cd = Math.hypot(...l[i][1].map((q, j) => q - l[i + 1][1][j])); if (cd < 0.02) continue; const [x, z] = k.split(',').map(Number), key = `${l[i][2]} su ${l[i + 1][2]} ${Math.round(d)}mm y${l[i][0].toFixed(2)} @${Math.round((x * S) / 5) * 5},${Math.round((z * S) / 5) * 5}`; bad.set(key, (bad.get(key) ?? 0) + 1); } }
    return [...bad].filter((q) => q[1] > 4).sort((a, c) => c[1] - a[1]);
  }, [MM]); tot += out.length; console.log(`— ${id}: ${out.length}`); for (const [k, n] of out.slice(0, +(process.argv[4] ?? 14))) console.log(`   ${(n / 100).toFixed(2)} m²  ${k}`);
}
await b.close(); console.log('totale', tot);
