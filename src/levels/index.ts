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

export interface FloorDef { id: number; where: string; title: string; color: string; sel: boolean; build: () => Level }
export const FLOORS: FloorDef[] = [
  { id: 1, where: 'Piano 5 · Reparto 1', title: 'Soggiorni e Camere', color: '#ffd98a', sel: true, build: floor1 },
  { id: 2, where: 'Piano 4 · Reparto 2', title: 'Giardino e Terrazze', color: '#a9e2ee', sel: true, build: floor2 },
  { id: 3, where: 'Piano 3 · Reparto 3', title: 'Fai-da-Te', color: '#9fd8c0', sel: true, build: floor3 },
  { id: 4, where: 'Piano 2 · Reparto 4', title: 'Cucine e Ristorante', color: '#f7b96b', sel: true, build: floor4 },
  { id: 5, where: 'Piano 1 · Reparto 5', title: 'Luci e Specchi', color: '#a9bdb2', sel: true, build: floor5 },
  { id: 6, where: 'Piano 0 · Reparto 6', title: 'Magazzino e Casse', color: '#f0bd7a', sel: true, build: floor6 },
  { id: 7, where: 'Piano -1 · Reparto 7', title: 'Camerette e Giochi', color: '#f7bfd0', sel: true, build: floor7 },
  { id: 8, where: 'Ultimo piano · Finale', title: 'La Direzione', color: '#b9b4ff', sel: true, build: floor8 },
  { id: 9, where: 'Uscita', title: 'Svendita totale', color: '#fff', sel: false, build: credits },
  // si apre solo con otto viti avanzate
  { id: 10, where: 'Piano che non c’è · Reparto 0', title: 'Assistenza clienti', color: '#cfeee6', sel: false, build: kind },
  { id: 11, where: 'Fuori', title: 'Casa', color: '#fff', sel: false, build: home },
];
export const floorDef = (id: number) => FLOORS.find((f) => f.id === id) ?? FLOORS[0];
