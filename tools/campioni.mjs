// I campioni audio stanno in src/assets/campioni.json (nome → base64), così il progetto resta leggero da caricare.
// node tools/campioni.mjs estrai → li scrive in src/assets/audio · node tools/campioni.mjs unisci → rimette nel file ciò che c'è in quella cartella
import fs from 'node:fs'; const F = 'src/assets/campioni.json', D = 'src/assets/audio';
if (process.argv[2] === 'estrai') { fs.mkdirSync(D, { recursive: true }); const P = JSON.parse(fs.readFileSync(F, 'utf8')); for (const [n, d] of Object.entries(P)) fs.writeFileSync(`${D}/${n}`, Buffer.from(d, 'base64')); console.log(Object.keys(P).length, 'campioni in', D); }
else if (process.argv[2] === 'unisci') { const L = fs.readdirSync(D).filter((n) => /\.(mp3|wav)$/.test(n)).sort(); fs.writeFileSync(F, '{\n' + L.map((n) => JSON.stringify(n) + ': ' + JSON.stringify(fs.readFileSync(`${D}/${n}`).toString('base64'))).join(',\n') + '\n}\n'); console.log(L.length, 'campioni in', F); }
else console.log('uso: node tools/campioni.mjs estrai | unisci');
