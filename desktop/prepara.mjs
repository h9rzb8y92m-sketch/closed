// Copia il gioco già unito in un solo file dentro la versione per computer.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), to = path.join(here, 'gioco'); fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to, { recursive: true }); fs.copyFileSync(path.join(here, '..', 'dist-single', 'index.html'), path.join(to, 'index.html')); console.log('desktop/gioco/index.html pronto');
