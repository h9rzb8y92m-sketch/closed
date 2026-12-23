// Quanto è grande davvero lo schermo, e da che parte è girato.
// iOS sbaglia i conti: un'app aperta dalla Home nasce più bassa di quanto è alta la barra di stato e resta così finché non si ruota il telefono (WebKit 301108, 313800);
// e dopo una rotazione le misure nuove arrivano in ritardo. Qui si misura più volte, si chiede subito l'altezza piena e tutto il resto del gioco legge da qui.
const D = document.documentElement, nav = navigator as Navigator & { standalone?: boolean };
/** aperta dalla schermata Home di iPhone o iPad */ const APP = nav.standalone === true;
/** telefono o tablet: si tiene in mano e si può girare */ const HAND = matchMedia('(pointer: coarse)').matches && nav.maxTouchPoints > 0 && !('closedPC' in window);
export const view = { w: innerWidth, h: innerHeight, /** in verticale: il gioco è fermo e invita a girare */ turned: false };
const subs: (() => void)[] = [], turns: ((on: boolean) => void)[] = []; let since = performance.now();
export const onFit = (f: () => void) => { subs.push(f); };
export const onTurn = (f: (on: boolean) => void) => { turns.push(f); };
/** La finestra è stretta ma il dispositivo è già in orizzontale: succede su iPad con due app affiancate. */
export const sideways = () => { const a = (window as unknown as { orientation?: number }).orientation; return a !== undefined ? Math.abs(a) === 90 : !!screen.orientation?.type.startsWith('landscape'); };

function fit() {
  const b = document.body; if (!b) return;
  if (APP) {
    const s = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)], wide = innerWidth > innerHeight, full = wide ? s[0] : s[1], gap = full - innerHeight, short = Math.abs(innerWidth - (wide ? s[1] : s[0])) <= 1 && gap > 12 && gap < 120;
    // per un secondo e mezzo si insiste con l'altezza piena, che è ciò che convince iOS a cedere lo spazio; se non lo cede ci si centra in quello che c'è, senza tagliare i pulsanti
    b.style.height = `${short && performance.now() - since < 1500 ? full : innerHeight}px`;
  }
  if (D.scrollTop || b.scrollTop || scrollY) scrollTo(0, 0);
  const w = b.clientWidth || innerWidth, h = b.clientHeight || innerHeight, was = view.turned; view.turned = HAND && h > w;
  if (w !== view.w || h !== view.h) { view.w = w; view.h = h; for (const f of subs) f(); }
  if (was !== view.turned) for (const f of turns) f(view.turned);
}
let timers: number[] = [];
function settle(fresh: boolean) { if (fresh) since = performance.now(); timers.forEach(clearTimeout); timers = [0, 60, 160, 320, 600, 1000, 1550, 2500].map((t) => window.setTimeout(fit, t)); fit(); }
/** Da chiamare una volta sola, all'avvio. */
export function watchScreen() {
  addEventListener('resize', () => settle(false)); addEventListener('orientationchange', () => settle(true)); addEventListener('pageshow', () => settle(true)); window.visualViewport?.addEventListener('resize', fit); screen.orientation?.addEventListener?.('change', () => settle(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) settle(true); }); new ResizeObserver(fit).observe(document.body); settle(true);
  // dove è permesso (app installata su Android) si blocca l'orizzontale e l'invito non serve
  if (HAND) (screen.orientation as unknown as { lock?: (o: string) => Promise<void> } | undefined)?.lock?.('landscape').catch(() => { /* iOS e browser non lo consentono */ });
}
