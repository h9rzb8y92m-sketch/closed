// 120 Hz su iPhone e iPad. Safari aggiorna le pagine a 60 Hz anche sui display ProMotion, a meno di spegnere un'opzione nascosta
// (Impostazioni › App › Safari › Avanzate › Feature Flags › «Prefer Page Rendering Updates near 60fps»).
// Un canvas "fuori schermo" però consegna i suoi fotogrammi appena sono pronti, senza aspettare la pagina: qui se ne disegna uno in più a metà di ogni intervallo.
// Se per due avvii di fila la pagina non arriva in fondo al caricamento, al terzo si torna da soli alla strada normale.
const KEY = 'closed.120', get = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* senza memoria si riprova ogni volta */ } };

const ua = navigator.userAgent; /** Safari, su qualunque dispositivo */ export const SAFARI = /AppleWebKit/.test(ua) && !/Chrome|Chromium|Android/.test(ua);
/** iPhone, iPod o iPad (che si presenta come un Mac con lo schermo tattile) */
const APPLE = SAFARI && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
/** misure dei modelli che non hanno ProMotion: lì il doppio dei fotogrammi consumerebbe batteria e basta */
const SIXTY = ['320x568', '360x780', '375x667', '414x736', '375x812', '414x896', '744x1133', '768x1024', '810x1080', '820x1180', '834x1112'];
const size = [screen.width, screen.height].sort((a, b) => a - b).join('x'), forced = location.hash.includes('turbo');

class Turbo {
  /** in funzione in questo avvio */ on = false; /** il dispositivo non regge il doppio dei fotogrammi: si resta al passo della pagina */ rest = false; private frames = 0; private metro: HTMLElement | null = null;
  get wanted() { const v = get(); return forced || (SAFARI && v === 'si') || (APPLE && v !== 'no' && v !== 'prova2' && !SIXTY.includes(size)); }
  toggle() { set(this.wanted ? 'no' : 'si'); location.reload(); }
  /** Stacca il canvas dalla pagina, prima che qualcuno ci disegni. */
  take(c: HTMLCanvasElement): HTMLCanvasElement | OffscreenCanvas { if (!this.wanted || typeof c.transferControlToOffscreen !== 'function') return c; const was = get(); if (was !== 'si' && was !== 'ok') set(was === 'prova' ? 'prova2' : 'prova'); try { const o = c.transferControlToOffscreen(); this.on = true; return o; } catch { set(was ?? 'no'); return c; } }
  /** Non ha funzionato: canvas nuovo e strada normale. */
  giveUp(c: HTMLCanvasElement) { this.on = false; set('no'); const n = c.cloneNode() as HTMLCanvasElement; c.replaceWith(n); return n; }
  /** Un puntino quasi invisibile che corre: finché si muove, iOS tiene il display alla frequenza più alta. */
  private beat(run: boolean) { if (!this.metro) { const e = (this.metro = document.createElement('i')); e.id = 'metro'; e.setAttribute('aria-hidden', 'true'); document.body.append(e); } const e = this.metro, w = innerWidth; e.style.setProperty('--w', w - 3 + 'px'); e.style.setProperty('--t', (w / 720).toFixed(3) + 's'); e.className = run ? 'on' : ''; }
  /** Dopo il fotogramma della pagina, prenota quello di mezzo. `every` = secondi fra due fotogrammi della pagina. */
  between(t: number, every: number, run: boolean, draw: (t: number) => void) {
    if (!this.on) return; if (++this.frames === 90 && get()?.startsWith('prova')) set('ok'); if (this.frames % 30 === 1) this.beat(run); if (!run || this.rest || every < 0.0135 || every > 0.021) return;
    const half = every * 500, left = t + half - performance.now(); if (left > -half * 0.4) window.setTimeout(() => { if (this.on && performance.now() - t < every * 1000 * 0.92) draw(t + half); }, Math.max(0, left - 0.5));
  }
  stop() { this.on = false; this.metro?.remove(); this.metro = null; }
}
export const turbo = new Turbo();
