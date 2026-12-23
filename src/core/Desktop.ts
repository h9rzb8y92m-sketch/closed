// Ponte con la versione per computer (cartella desktop/): nel browser e sui telefoni non esiste e non cambia niente.
export type UiSize = 'S' | 'M' | 'L';
interface Bridge { full(): boolean; setFull(on: boolean): void; ui(): UiSize; setUi(s: UiSize): void; quit(): void }
export const PC = (window as unknown as { closedPC?: Bridge }).closedPC ?? null;

if (PC) {
  document.documentElement.classList.add('pc');
  // il puntatore sparisce mentre si gioca e torna appena si muove il mouse
  let id = 0; const show = () => { document.documentElement.classList.remove('nocur'); clearTimeout(id); id = window.setTimeout(() => document.documentElement.classList.add('nocur'), 2200); };
  addEventListener('pointermove', show); addEventListener('pointerdown', show); show();
}
