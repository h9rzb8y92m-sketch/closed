// Dove stanno, reparto per reparto, cunicoli, zone fuori strada, commissioni e minigiochi. Le coordinate sono quelle vere (si leggono con tools/pianta.mjs).
// Mappe dei cunicoli: A e B ingressi, S cartello, c timbro, s vapore, e occhi, d papera, g nano ladro, t trappola dichiarata, j pugno a molla, P foto dei resi.
import { Shape } from '../graphics/Shape';
import { C, F, G, type Kit } from './Kit';
import { cimitero, nook, oscura, pausa, sorveglianza, stamp, tavolo, tunnel, TUNNELS, type Side } from './Explore';
import { bisca, bowling, martello, montaggio } from './Minis';
import { bagnino, cantiere, contessa, critico, kevin, nascondino, pina, stagista } from './Quests';

export function extras(b: Kit, id: number) {
  const room = (x: number, z: number) => b.rooms.find((q) => x > q.r[0] - 0.3 && x < q.r[2] + 0.3 && z > q.r[1] - 0.3 && z < q.r[3] + 0.3), y = (x: number, z: number) => room(x, z)?.y ?? 0, at = (x: number, z: number): [number, number, number] => [x, y(x, z), z];
  /** Punto sul filo interno della parete del lato indicato. */
  const wall = (x: number, z: number, s: Side): [number, number, number, Side] => { const q = room(x, z)!, r = q.r; return [s === 'W' ? r[0] + 0.16 : s === 'E' ? r[2] - 0.16 : x, q.y, s === 'N' ? r[1] + 0.16 : s === 'S' ? r[3] - 0.16 : z, s]; }; const k = b.k, plan = (v: number) => v / k;
  if (id === 1) {
    tunnel(b, 1, wall(19.6, -12, 'S'), wall(-6.6, -12, 'S'), { map: ['#############', '#..P#.....c.#', '#.###.###.###', '#.S...#d#..e#', '#.#.###.###.#', '#.#..j......#', '#.###.###.#.#', '#A#...#q..#B#', '#############'], c: 0x7a5a48, f: ['wood', 0x8a6a4a], signs: ['Intercapedine.\n\nDa qui il personale la guarda passare. Per favore, non saluti: ci distrae.'], say: 'Lì dentro non c’è niente. Lì dentro non c’è niente. Lì dentro…' });
    nook(b, 1, wall(-18, 20.5, 'S'), pausa); pina(b, at(44, -43), [2.1, 0.05, 346.3]); montaggio(b, plan(-19.4), plan(3.4));
  } else if (id === 2) {
    tunnel(b, 2, wall(2, 0, 'S'), wall(16, 0, 'S'), { map: ['###############', '#A..#...#..g..#', '###.#.#.#.###.#', '#g..#.#...#c#.#', '#.###.#####.#.#', '#...#.S.g.e...#', '#.#.#######.#.#', '#g#...d.....#B#', '###############'], c: 0x5a4632, f: ['turf', 0x4f7a42], signs: ['Tana collettiva.\n\nPulirsi il cappello prima di entrare. Chi ruba, divide.'], say: 'Quelle risatine non sono in filodiffusione.' });
    nook(b, 2, wall(-37, -14, 'W'), cimitero); bagnino(b, [-33.8, 0.5, 18], [-16.2, 0.55, 21]);
  } else if (id === 3) {
    tunnel(b, 3, wall(28, -24, 'S'), wall(50, -24, 'S'), { map: ['###############', '#A.s...#..s..e#', '###.##.#.##.#.#', '#...#..s.#..#.#', '#.#.#.##.#.##.#', '#S#...#c.#..s.#', '#.###.####.##.#', '#..s....j..#.B#', '###############'], c: 0x6f7b88, f: ['plate', 0x4a525c], signs: ['Condotto dell’aria.\n\nL’aria calda sale. L’aria fredda scende. Lei, resti dov’è.'], say: 'È dentro al condotto. Accendiamo il riscaldamento?' });
    nook(b, 3, wall(-17, -18.5, 'W'), martello); b.solid(-15.1, -27, -13.9, -26.15, 4, 9, 'wall'); cantiere(b, at(36.5, 9.2));
  } else if (id === 4) {
    tunnel(b, 4, wall(-19.5, 4, 'S'), wall(-24, -12, 'W'), { map: ['#############', '#A..e#...c###', '###..#.######', '#d.#.#.....d#', '#.##.#####.##', '#.t..S...#..#', '####.###.##.#', '#d...#d...j.#', '###.####.##.#', '#B......g...#', '#############'], c: 0x7d8790, f: ['tile', 0x9ab0a8], signs: ['Scarico della cucina.\n\nQui finiscono gli avanzi. Benvenuto.'], say: 'È nello scarico. Aprite l’acqua. No, aspettate: prima finisca di leggere.' });
    nook(b, 4, wall(36, -21, 'E'), tavolo); critico(b, at(8.6, -20), [at(34, -34), at(13, -35.4), at(29, -18.6)]);
  } else if (id === 5) {
    tunnel(b, 5, wall(-30, -6, 'W'), wall(-12.5, 6, 'S'), { map: ['###############', '#A....#...#..e#', '#.###.#.#.#.#.#', '#.#S..#.#...#.#', '#.#.###.#####.#', '#.#.....#c..#.#', '#.#####.###.#.#', '#..e..#..t....#', '#####.###.###.#', '#B....d...#e..#', '###############'], c: 0x4a4670, f: ['slab', 0x6a659a], signs: ['Dietro lo specchio.\n\nQui destra è sinistra, e sinistra è peggio.'], say: 'È passato dietro lo specchio. Ora i comandi li legge lui.', flip: true });
    nook(b, 5, wall(-27, -25, 'W'), oscura); b.solid(27.05, -10.5, 28.1, -9.9, -0.5, 4, 'wall'); contessa(b, at(-29.4, 7.6), [-11.5, y(-12, -24) + 0.1, -24]);
  } else if (id === 6) {
    tunnel(b, 6, wall(12, 14, 'S'), wall(38, 14, 'S'), { map: ['#################', '#A..#....#...e..#', '#.#.#.##.#.####.#', '#.#...#..#.#c.#.#', '#.#####.##.##.#.#', '#..d..S....#....#', '###.#####.##.##.#', '#...j...#..t..#B#', '#################'], c: 0xb98a5a, f: ['wood', 0xa87a48], signs: ['Sotto i pallet.\n\nAltezza utile: un metro e quindici. Che coincidenza.'], say: 'Qualcuno cammina sotto i pallet. Ne appoggiamo altri?' });
    nook(b, 6, wall(-5, -31, 'E'), bisca); kevin(b, at(11.4, -14.6), at(39.4, -15.6));
  } else if (id === 7) {
    tunnel(b, 7, wall(12, -34, 'S'), wall(23, -34, 'S'), { map: ['#############', '#A.j...#..d.#', '###.##.#.##.#', '#g..#..#.#..#', '#.###.##.#.##', '#..S#.......#', '##.###.####.#', '#d...#.#c.j.#', '###.#..####.#', '#g....d...B##', '#############'], c: 0xcf9f66, f: ['wood', 0xb98a5a], signs: ['Castello di cartone.\n\nVietato ai grandi. Lei quanti anni si sente?'], say: 'Quel castello ha sette anni e nessuna licenza edilizia.' });
    nook(b, 7, wall(-30, -2, 'W'), bowling); nascondino(b, at(-12.8, 7.6), [at(-29.4, -17.6), at(-12.6, -9), at(-28.6, 7.4)]);
  } else if (id === 8) {
    tunnel(b, 8, wall(35, 4, 'E'), wall(14, 9, 'S'), { map: ['###############', '#A..#.....#..e#', '#.#.#.###.#.#.#', '#.#...#S..#.#.#', '#.#####.###.#.#', '#...s...#P..#.#', '###.#####.###.#', '#e..#V..#.....#', '#.#.#.#.###.#.#', '#.#...#...s.#B#', '###############'], c: 0x565c6a, f: ['concrete', 0x5f6672], signs: ['Cavedio della Direzione.\n\nSolo cavi. E la Voce, ma non è in elenco.'], say: 'No. Lì no. Torni indietro. Sul serio, stavolta.', spec: { V: voce } });
    nook(b, 8, wall(10, 7, 'W'), sorveglianza); stagista(b, at(12, -13), [at(33.5, -12.6), at(34.6, 8.6), at(18.5, 8.4)]);
  }
}

/** In fondo al cavedio: chi è che parla all'altoparlante per tutto il gioco. */
function voce(b: Kit, x: number, z: number) {
  const n = b.obj(F.gnome(C.navy), x, 0.34, z - 0.35); b.deco(new Shape().box(0.7, 0.36, 0.5, C.red, 0, 0, 0, { t: 'fabric', b: 0.06 }).build(), x, z - 0.4); b.deco(F.desk(), x, z + 0.25, { s: 0.55 }); b.obj(b.L.own(new Shape().cyl(0.14, 0.16, 0.04, C.black, 0, 0, 0, { seg: 14 }).cyl(0.02, 0.02, 0.34, C.metal, 0, 0.03, 0, { seg: 6 }).ball(0.08, C.greyD, 0, 0.4, 0, { seg: 12, t: 'metal' }).build()), x, 0.45, z + 0.12); b.solid(x - 0.5, z - 0.6, x + 0.5, z + 0.45, 0, 0.9, 'segreto'); let st = 0;
  const T1 = ['…e ora un annuncio per il cliente. Il cliente è pregato di… di…', 'Oh. È qui.', 'Sì. Sono io. La Voce. Me la immaginava più alta, vero? Tutti.', 'Faccio questo lavoro dal 1987. Leggo quello che mi scrivono i mobili. Le cattiverie le aggiungo io.', 'Senta. Le timbro la tessera, ma lei non mi ha visto. Se lo sanno i divani, mi mettono in giardino.'];
  b.talk(x, z + 0.9, 'Ascolta', () => { if (st < T1.length) { G.hud.dialog(T1[st++], st < 3 ? '???' : 'LA VOCE'); G.audio.sfx('squeak', 0.5); if (st === T1.length) stamp('t.8', TUNNELS[7], 'CUNICOLO SCOPERTO'); } else G.hud.say('…siamo in onda. Se ne vada. Con affetto.', 2.4); }, 1.6); b.L.tickers.push(() => { n.rotation.y = Math.sin(b.L.time * 1.4) * 0.25; n.position.y = 0.34 + Math.abs(Math.sin(b.L.time * 5)) * 0.03; });
}
