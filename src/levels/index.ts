// Registro dei reparti. `sel` = compare nella selezione reparti.
import type { Level } from './LevelBuilder';
import { floor1 } from './Floor1_Showroom';
import { floor2 } from './Floor2_Garden';
import { floor3 } from './Floor3_Warehouse';
import { floor4 } from './Floor4_Kitchen';
import { floor5 } from './Floor5_Mirrors';
import { floor6 } from './Floor6_Depot';
import { floor7 } from './Floor7_Kids';
import { floor8, credits } from './Floor8_Office';

import { home, kind } from './Floor0_Kind';
import { reclami } from './Mezz1_Reclami';
import { carrello } from './Mezz2_Carrello';
import { materassi } from './Mezz3_Materassi';
import { appartamento } from './Mezz4_Appartamento';
import { manuale } from './Mezz5_Manuale';
import { ascensore } from './Mezz6_Ascensore';

export interface FloorDef { id: number; where: string; title: string; color: string; sel: boolean; build: () => Level }
/** I reparti si susseguono in quest'ordine: fra un piano e l'altro c'è un ammezzato (21-26) in cui si gioca con altre regole. */
export const ORDER = [1, 21, 2, 22, 3, 23, 4, 24, 5, 25, 6, 7, 26, 8, 9];
export const rank = (id: number) => { const i = ORDER.indexOf(id); return i < 0 ? 99 : i; };
/** Dopo `from` si crede di andare a `to`: se in mezzo c'è un ammezzato si passa da lì. */
export const via = (from: number, to: number) => { const a = ORDER.indexOf(from), c = ORDER.indexOf(to); return a >= 0 && c > a + 1 && ORDER[a + 1] > 20 ? ORDER[a + 1] : to; };
export const FLOORS: FloorDef[] = [
  { id: 1, where: 'Piano 5 · Reparto 1', title: 'Soggiorni e Camere', color: '#ffd98a', sel: true, build: floor1 },
  { id: 21, where: 'Ammezzato 4½', title: 'Ufficio Reclami', color: '#d9c9a8', sel: true, build: reclami },
  { id: 2, where: 'Piano 4 · Reparto 2', title: 'Giardino e Terrazze', color: '#a9e2ee', sel: true, build: floor2 },
  { id: 22, where: 'Ammezzato 3½', title: 'Rampa carrelli', color: '#f2a65a', sel: true, build: carrello },
  { id: 3, where: 'Piano 3 · Reparto 3', title: 'Fai-da-Te', color: '#9fd8c0', sel: true, build: floor3 },
  { id: 23, where: 'Ammezzato 2½', title: 'Materassi, di notte', color: '#9fb0e8', sel: true, build: materassi },
  { id: 4, where: 'Piano 2 · Reparto 4', title: 'Cucine e Ristorante', color: '#f7b96b', sel: true, build: floor4 },
  { id: 24, where: 'Ammezzato 1½', title: 'Appartamento tipo', color: '#e8c9b0', sel: true, build: appartamento },
  { id: 5, where: 'Piano 1 · Reparto 5', title: 'Luci e Specchi', color: '#a9bdb2', sel: true, build: floor5 },
  { id: 25, where: 'Ammezzato ½', title: 'Il manuale', color: '#f4f1e6', sel: true, build: manuale },
  { id: 6, where: 'Piano 0 · Reparto 6', title: 'Magazzino e Casse', color: '#f0bd7a', sel: true, build: floor6 },
  { id: 7, where: 'Piano -1 · Reparto 7', title: 'Camerette e Giochi', color: '#f7bfd0', sel: true, build: floor7 },
  { id: 26, where: 'Vano tecnico', title: 'L’ascensore', color: '#c9ced6', sel: true, build: ascensore },
  { id: 8, where: 'Ultimo piano · Finale', title: 'La Direzione', color: '#b9b4ff', sel: true, build: floor8 },
  { id: 9, where: 'Uscita', title: 'Svendita totale', color: '#fff', sel: false, build: credits },
  // si apre solo con otto viti avanzate
  { id: 10, where: 'Piano che non c’è · Reparto 0', title: 'Assistenza clienti', color: '#cfeee6', sel: false, build: kind },
  { id: 11, where: 'Fuori', title: 'Casa', color: '#fff', sel: false, build: home },
];
export const floorDef = (id: number) => FLOORS.find((f) => f.id === id) ?? FLOORS[0];
