// CLOSED! per Windows: una finestra che contiene lo stesso gioco del telefono, con l'interfaccia ingrandita in proporzione al monitor.
const { app, BrowserWindow, ipcMain, Menu, screen, shell } = require('electron');
const fs = require('node:fs'), path = require('node:path');

// L'interfaccia è disegnata per uno schermo di circa 1120 × 620 punti: qui si calcola quanto ingrandirla. Cambia questi numeri per averla più grande o più piccola.
const BASE = { w: 1120, h: 620 }, SIZE = { S: 0.82, M: 1, L: 1.22 };

app.setName('CLOSED - Fuga dall Iperarredo');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu'); // sui portatili con due schede video usa quella veloce
if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
const file = () => path.join(app.getPath('userData'), 'finestra.json');
const prefs = { full: true, ui: 'M', w: 1280, h: 720 };
const load = () => { try { Object.assign(prefs, JSON.parse(fs.readFileSync(file(), 'utf8'))); } catch { /* primo avvio */ } if (!SIZE[prefs.ui]) prefs.ui = 'M'; };
const save = () => { try { fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.writeFileSync(file(), JSON.stringify(prefs)); } catch { /* disco pieno o protetto: si gioca lo stesso */ } };

function scale() {
  if (!win || win.isDestroyed()) return; const [w, h] = win.getContentSize(); if (w < 50 || h < 50) return;
  const z = Math.min(5, Math.max(0.6, Math.min(w / BASE.w, h / BASE.h) * SIZE[prefs.ui])); if (Math.abs(win.webContents.getZoomFactor() - z) > 0.004) win.webContents.setZoomFactor(z);
}
function full(on) { if (!win) return; prefs.full = on; win.setFullScreen(on); if (!on) { win.setContentSize(prefs.w, prefs.h); win.center(); } save(); setTimeout(scale, 60); }

function create() {
  load(); const a = screen.getPrimaryDisplay().workAreaSize; prefs.w = Math.min(prefs.w, a.width); prefs.h = Math.min(prefs.h, a.height - 40);
  win = new BrowserWindow({ width: prefs.w, height: prefs.h, useContentSize: true, minWidth: 760, minHeight: 440, show: false, center: true, fullscreen: prefs.full, backgroundColor: '#17171d', title: 'CLOSED! – Fuga dall’Iperarredo', icon: path.join(__dirname, 'risorse', 'icona.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: true, spellcheck: false } });
  Menu.setApplicationMenu(null); const wc = win.webContents;
  wc.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) void shell.openExternal(url); return { action: 'deny' }; }); wc.on('will-navigate', (e) => e.preventDefault());
  // F11 o Alt+Invio: schermo intero. Le scorciatoie del browser (ingrandire, ricaricare) restano spente
  wc.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; const k = i.key.toLowerCase(); if (k === 'f11' || (i.alt && k === 'enter')) { e.preventDefault(); full(!win.isFullScreen()); } else if ((i.control || i.meta) && ['+', '-', '=', '0', 'r', 'w', 'p'].includes(k)) e.preventDefault(); });
  win.on('resize', () => { scale(); if (!win.isFullScreen() && !win.isMaximized()) { [prefs.w, prefs.h] = win.getContentSize(); } }); win.on('enter-full-screen', scale); win.on('leave-full-screen', scale); win.on('close', save);
  wc.on('did-finish-load', scale); const show = () => { if (win && !win.isDestroyed() && !win.isVisible()) { scale(); win.show(); win.focus(); } }; win.once('ready-to-show', show); setTimeout(show, 6000); // se la scheda video è lenta a partire la finestra compare comunque
  let again = true; wc.on('render-process-gone', () => { if (again) { again = false; wc.reload(); } }); void win.loadFile(path.join(__dirname, 'gioco', 'index.html'));
}

const mine = (e) => win && e.sender === win.webContents;
ipcMain.on('pc:stato', (e) => { e.returnValue = mine(e) ? { full: win.isFullScreen(), ui: prefs.ui } : { full: false, ui: 'M' }; });
ipcMain.on('pc:intero', (e, on) => { if (mine(e)) full(!!on); });
ipcMain.on('pc:ui', (e, s) => { if (mine(e) && SIZE[s]) { prefs.ui = s; save(); scale(); } });
ipcMain.on('pc:esci', (e) => { if (mine(e)) app.quit(); });
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(create);
