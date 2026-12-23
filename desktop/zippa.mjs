// Raccoglie il programma in CLOSED-Windows e ne fa uno zip da mandare agli amici: out-windows/CLOSED Windows.zip
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out-windows'), dir = path.join(out, 'CLOSED-Windows'), zip = path.join(out, 'CLOSED Windows.zip');
fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(zip, { force: true }); fs.renameSync(path.join(out, 'win-unpacked'), dir);
if (process.platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${dir}' -DestinationPath '${zip}'`], { stdio: 'inherit' }); else execFileSync('zip', ['-r', '-q', '-X', zip, 'CLOSED-Windows'], { cwd: out, stdio: 'inherit' });
console.log('pronto:', zip, (fs.statSync(zip).size / 1e6).toFixed(0), 'MB');
