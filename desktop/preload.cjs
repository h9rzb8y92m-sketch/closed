// L'unico ponte fra il gioco e Windows: schermo intero, grandezza dell'interfaccia, uscita.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('closedPC', {
  full: () => ipcRenderer.sendSync('pc:stato').full, setFull: (on) => ipcRenderer.send('pc:intero', !!on),
  ui: () => ipcRenderer.sendSync('pc:stato').ui, setUi: (s) => ipcRenderer.send('pc:ui', String(s)), quit: () => ipcRenderer.send('pc:esci'),
});
