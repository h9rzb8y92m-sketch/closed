// L'interfaccia è fatta degli stessi materiali del negozio: legno, stoffa, cartone e vernice dipinti dal generatore di texture del gioco,
// colorati con la stessa tavolozza dei mobili e illuminati dalla stessa parte. Qui diventano sfondi per il foglio di stile (var --t-*).
import { TEX_ID, detailTexture, type TexName } from '../graphics/Tex';
import { C } from '../graphics/MeshFactory';

const N = 256;
/** nome della variabile → [materiale, colore, rilievo] */
const MAT: Record<string, [TexName, number, number]> = {
  walnut: ['wood', C.walnut, 0.5], wood: ['wood', C.wood, 0.5], pine: ['wood', C.woodL, 0.45], card: ['card', C.card, 0.35], tape: ['card', C.tape, 0.2], cream: ['paint', 0xfaeed2, 0.12], white: ['paint', 0xfffaf0, 0.1],
  yellow: ['paint', C.yellow, 0.14], red: ['paint', 0xe5383b, 0.14], teal: ['paint', C.teal, 0.14], sky: ['paint', C.sky, 0.14], metal: ['metal', C.metal, 0.25], green: ['fabric', 0x86cf76, 0.5], coral: ['fabric', 0xf58a78, 0.5], cherry: ['fabric', C.red, 0.5], rug: ['carpet', 0x8c4a6a, 0.35], rug2: ['carpet', C.cream, 0.3],
};
export function paintMaterials() {
  const src = detailTexture().image.data as Uint8Array, cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = cv.height = N; const im = c.createImageData(N, N), d = im.data, st = document.documentElement.style;
  for (const [name, [tex, col, bump]] of Object.entries(MAT)) {
    const o = TEX_ID[tex] * N * N * 4, q = tex === 'paint' ? 0.4 : 1 /* vernice più uniforme: ci si legge sopra */, rgb = [(col >> 16) & 255, (col >> 8) & 255, col & 255];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4, up = (((y + N - 1) % N) * N + x) * 4, lf = (y * N + ((x + N - 1) % N)) * 4, li = 1 + (((src[o + i + 3] - src[o + up + 3]) + (src[o + i + 3] - src[o + lf + 3])) / 255) * bump * -0.35; // luce dall'alto a sinistra, come nelle stanze
      for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, rgb[k] * (1 + (src[o + i + k] / 127.5 - 1) * q) * li); d[i + 3] = 255;
    }
    c.putImageData(im, 0, 0); st.setProperty(`--t-${name}`, `url(${cv.toDataURL('image/jpeg', 0.86)}) 0 0 / 168px`);
  }
}
