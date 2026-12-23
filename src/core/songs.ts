// Spartiti originali. Ogni token vale una suddivisione: nota, "-" = tieni, "." = pausa.
// Il tema del negozio (MOTIVO) torna in ogni reparto con abiti diversi: allegro, stonato, western, natalizio, trionfale.
export type Inst = 'vibes' | 'ep' | 'flute' | 'steel' | 'bass' | 'organ' | 'accordion' | 'pluck' | 'whistle' | 'bell' | 'chip' | 'lead' | 'brass' | 'strings' | 'theremin' | 'box';
export interface Song {
  bpm: number; steps: number; swing?: number; gain: number; /** taglio degli acuti di strumenti e batteria */ lp?: number; dlp?: number; /** eco sulla melodia */ echo?: number; /** fruscio del disco */ dust?: number; rev?: number; wob?: number; tr?: number;
  chords: string[]; comp?: { i: Inst; p: string; v: number; oct?: number }[]; bass?: { p: string; v: number; i?: Inst };
  mel: { i: Inst; v: number; div: number; n: string; oct?: number; alt?: number }[]; drums: Record<string, { p: string; v: number }>; amb?: [string, number, number][];
}
const M_A = `A4 . C5 - E5 - D5 C5  - - A4 - F#4 . A4 -  Bb4 . D5 - F5 - E5 D5  - - Bb4 - G4 . . .
             C5 . E5 - G5 - F5 E5  - - C5 - A4 . F#5 -  F5 - D5 - Bb4 - A4 G4  E5 - - - . . C5 C5`;
const M_B = `D5 - - F5 - - A5 -  Ab5 - - F5 - - Db5 -  C5 - - E5 - - G5 -  F#5 - - - D5 - C5 A4
             Bb4 - A4 Bb4 - D5 - F5  E5 - D5 C5 - Bb4 - G4  A4 - - C5 - - F5 -  F5 - - - . . . .`;
const CH = 'Fmaj7 D7 Gm7 C7 Am7 D7 Gm7 C7 Bbmaj7 Bbm7 Am7 D7 Gm7 C7 Fmaj7 C7'.split(' ');

export const SONGS: Record<string, Song> = {
  muzak: { bpm: 116, steps: 16, gain: 0.8, lp: 5200, rev: 0.32, echo: 0.13, dust: 0.08, chords: CH, comp: [{ i: 'ep', p: 'x..x..x...x..x..', v: 0.24 }], bass: { p: '1.....5.5.....1.', v: 0.42 }, mel: [{ i: 'vibes', v: 0.3, div: 2, n: M_A + ' ' + M_B }, { i: 'flute', v: 0.12, div: 2, n: M_A + ' ' + M_B, oct: 1, alt: 2 }],
    drums: { d_rim: { p: 'x..x..x...x..x..', v: 0.2 }, d_kickN: { p: 'x.....x.x.....x.', v: 0.3 }, d_shaker: { p: 'x.xxx.xxx.xxx.xx', v: 0.12 }, d_pedal: { p: '....x.......x...', v: 0.14 } } },
  garden: { bpm: 122, steps: 16, gain: 0.8, lp: 5400, rev: 0.32, echo: 0.17, chords: 'D G A7 D D G A7 D Bm Em A7 D G D A7 D'.split(' '), comp: [{ i: 'pluck', p: '..x...x...x...x.', v: 0.2 }, { i: 'organ', p: '..x...x...x...x.', v: 0.06 }], bass: { p: '1..1..5...1.5...', v: 0.44 },
    mel: [{ i: 'steel', v: 0.3, div: 2, n: `F#5 . A5 - F#5 . D5 E5  G5 - B5 - . G5 A5 B5  A5 . G5 . E5 . C#5 .  D5 - - . . A4 D5 E5
      F#5 . A5 - F#5 . D5 E5  G5 - B5 - . D6 B5 G5  E5 . G5 . E5 . C#5 .  D5 - - - . . . .
      B4 - D5 F#5 - F#5 E5 D5  E5 - - B4 - - . .  C#5 - E5 G5 - G5 F#5 E5  F#5 - - A5 - - . .
      B5 . B5 A5 . G5 . .  A5 . A5 G5 . F#5 . .  G5 - E5 - C#5 - A4 -  D5 - - - . . . .` }],
    drums: { d_kickP: { p: 'x...x...x...x...', v: 0.25 }, d_conga: { p: 'x..x..x.x..x.xx.', v: 0.24 }, d_shaker: { p: 'xxxxxxxxxxxxxxxx', v: 0.08 }, d_clapD: { p: '....x.......x...', v: 0.1 }, d_cow: { p: 'x.....x...x.....', v: 0.05 } }, amb: [['splash', 0.07, 13]] },
  night: { bpm: 72, steps: 16, gain: 0.8, lp: 2400, dlp: 3200, rev: 0.62, echo: 0.24, dust: 0.16, wob: 26, tr: -4, chords: CH, comp: [{ i: 'strings', p: 'x---------------', v: 0.06 }], bass: { p: '1.......5.......', v: 0.34 }, mel: [{ i: 'box', v: 0.24, div: 2, n: M_A + ' ' + M_B }], drums: { d_rim: { p: '....x.......x..x', v: 0.12 }, d_kickN: { p: 'x.........x.....', v: 0.26 }, d_hat: { p: '..x...x...x...x.', v: 0.06 } }, amb: [['door', 0.1, 17], ['knock', 0.14, 9]] },
  kitchen: { bpm: 144, steps: 16, swing: 0.16, gain: 0.78, lp: 4600, dlp: 4600, rev: 0.32, echo: 0.1, chords: 'Am E7 Am E7 Am Dm E7 Am F C E7 Am Dm Am E7 Am'.split(' '), comp: [{ i: 'pluck', p: '....x.......x...', v: 0.26 }, { i: 'accordion', p: '....x.......x...', v: 0.07 }], bass: { p: '1.......5.......', v: 0.46 },
    mel: [{ i: 'accordion', v: 0.13, div: 2, n: `A4 C5 E5 A5 - E5 C5 A4  G#4 B4 E5 G#5 - E5 B4 G#4  A4 C5 E5 A5 - B5 C6 A5  G#5 - E5 - . . E5 E5
      A5 - A5 G5 F5 - E5 D5  F5 - F5 E5 D5 - C5 B4  E5 D5 C5 B4 G#4 - B4 -  A4 - - - . . . .
      C6 - A5 - F5 - A5 -  G5 - E5 - C5 - E5 -  G#5 - F5 - E5 - D5 -  C5 - - E5 A5 - . .
      F5 E5 D5 F5 A5 - F5 -  E5 D5 C5 E5 A5 - E5 -  E5 F5 E5 D5 C5 - B4 -  A4 - - - . . . .` }],
    drums: { d_kickN: { p: 'x.......x.......', v: 0.3 }, d_snareA: { p: '....x.......x..x', v: 0.11 }, d_hat: { p: 'x...x.x.x...x.x.', v: 0.1 }, d_tamb: { p: '....x.......x...', v: 0.1 }, d_snap: { p: '....x.......x...', v: 0.14 } }, amb: [['glass', 0.09, 7]] },
  antique: { bpm: 104, steps: 12, gain: 0.8, lp: 4000, rev: 0.7, echo: 0.24, dust: 0.12, wob: 12, chords: 'Em Em Am Em C Am B7 B7 Em G Am Em C B7 Em B7'.split(' '), comp: [{ i: 'organ', p: '....x...x...', v: 0.09 }], bass: { p: '1...........', v: 0.42 },
    mel: [{ i: 'theremin', v: 0.1, div: 4, n: `E5 - B4  G5 - F#5  E5 - C5  B4 - -  C5 - E5  A5 - G5  F#5 - D#5  B4 - -
      E5 - B4  B5 - G5  A5 - E5  G5 - -  E5 - C5  D#5 - F#5  E5 - -  - . .` }, { i: 'box', v: 0.12, div: 2, alt: 2, n: 'B5 . E6 . G6 . . . . . . . A5 . C6 . E6 . . . . . . . G5 . C6 . E6 . . . . . . . F#5 . A5 . D#6 . . . . . . . B5 . E6 . G6 . . . . . . . A5 . C6 . E6 . . . . . . . E5 . G5 . C6 . B5 . D#6 . F#6 . E6 . . . . . . . . . . .' }],
    drums: { d_kickN: { p: 'x...........', v: 0.22 }, d_rim: { p: '....x...x...', v: 0.09 }, d_woodblk: { p: 'x.....x.....', v: 0.07 } }, amb: [['ghost', 0.12, 19], ['crow', 0.1, 23], ['owl', 0.07, 29]] },
  canyon: { bpm: 108, steps: 16, gain: 0.82, lp: 5000, dlp: 4800, rev: 0.46, echo: 0.2, chords: 'Am Am C G Am F E7 E7 Am C G D F C E7 Am'.split(' '), comp: [{ i: 'pluck', p: 'x.xxx.xxx.xxx.xx', v: 0.13 }], bass: { p: '1.....1.5.....5.', v: 0.46 },
    mel: [{ i: 'whistle', v: 0.16, div: 2, n: `A5 E5 A5 E5 A5 - - -  . . C6 B5 A5 G5 E5 -  G5 - E5 G5 C6 - - -  B5 - A5 G5 D5 - - -
      A5 E5 A5 E5 A5 - C6 -  F5 - A5 - C6 - A5 -  B5 - - G#5 - - E5 -  G#5 - - - . . . .
      E6 - - C6 - - A5 -  G5 - - E5 - - C5 -  D5 - - G5 - - B5 -  A5 - - F#5 - - D5 -
      A5 - G5 F5 - A5 - -  G5 - F5 E5 - G5 - -  F5 - E5 D5 - B4 - G#4  A4 - - - . . . .` }],
    drums: { d_kickN: { p: 'x.....x.x.....x.', v: 0.32 }, d_snareA: { p: '....x..x....x.xx', v: 0.08 }, d_tamb: { p: 'x.xxx.xxx.xxx.xx', v: 0.08 }, d_woodblk: { p: 'x..x..x.x..x..x.', v: 0.13 }, d_clapD: { p: '....x.......x...', v: 0.1 } }, amb: [['crow', 0.08, 17]] },
  xmas: { bpm: 132, steps: 16, swing: 0.08, gain: 0.76, lp: 5000, dlp: 4600, rev: 0.44, echo: 0.15, wob: 9, chords: 'G Em C D7 G B7 C D7 Em Bm C G Am7 D7 G D7'.split(' '), comp: [{ i: 'bell', p: 'x...x...x...x...', v: 0.07, oct: 1 }, { i: 'organ', p: '..x...x...x...x.', v: 0.05 }], bass: { p: '1...5...1...5...', v: 0.42 },
    mel: [{ i: 'bell', v: 0.2, div: 2, n: `B5 . D6 . G6 - F#6 E6  D6 . B5 . G5 - . .  E6 . D6 . C6 - B5 C6  A5 - - . D6 D6 . .
      B5 . D6 . G6 - F#6 E6  D#6 . F#6 . B6 - . .  C7 . B6 . G6 - E6 C6  D6 - F#6 - A6 - . .
      G6 - G6 F#6 E6 - B5 -  F#6 - F#6 E6 D6 - B5 -  E6 - E6 D6 C6 - E6 -  D6 - - B5 - - G5 -
      C6 . E6 . A6 - G6 E6  F#6 . D6 . C6 - A5 F#5  G5 - - - G6 - - -  F6 - - - . . . .` }],
    drums: { d_sleigh: { p: 'x.x.x.x.x.x.x.x.', v: 0.12 }, d_kickP: { p: 'x.......x.......', v: 0.25 }, d_snareA: { p: '....x.......x...', v: 0.08 }, d_hat: { p: '..x...x...x...x.', v: 0.07 } }, amb: [['jingle', 0.07, 8]] },
  cosmic: { bpm: 84, steps: 16, gain: 0.85, lp: 4200, rev: 0.85, echo: 0.28, chords: 'Fmaj7 Am7 Dm Bbmaj7 Fmaj7 Am7 Bbm7 C7'.split(' '), comp: [{ i: 'strings', p: 'x---------------', v: 0.11 }], bass: { p: '1...............', v: 0.3 }, mel: [{ i: 'box', v: 0.15, div: 1, n: 'F4 A4 C5 E5 F5 E5 C5 A4 F4 A4 C5 E5 F5 E5 C5 A4 A4 C5 E5 G5 A5 G5 E5 C5 A4 C5 E5 G5 A5 G5 E5 C5 D4 F4 A4 C5 D5 C5 A4 F4 D4 F4 A4 C5 D5 C5 A4 F4 Bb4 D5 F5 A5 Bb5 A5 F5 D5 Bb4 D5 F5 A5 Bb5 A5 F5 D5 F4 A4 C5 E5 F5 E5 C5 A4 F4 A4 C5 E5 F5 E5 C5 A4 A4 C5 E5 G5 A5 G5 E5 C5 A4 C5 E5 G5 A5 G5 E5 C5 Bb4 Db5 F5 Ab5 Bb5 Ab5 F5 Db5 Bb4 Db5 F5 Ab5 Bb5 Ab5 F5 Db5 C5 E5 G5 Bb5 C6 Bb5 G5 E5 C5 E5 G5 Bb5 C6 Bb5 G5 E5' }, { i: 'flute', v: 0.12, div: 8, alt: 2, n: 'A5 - G5 E5 F5 - D5 - C5 - E5 G5 Ab5 - G5 -' }], drums: {}, amb: [['sprinkle', 0.1, 11]] },
  boss: { bpm: 172, steps: 16, gain: 0.8, lp: 4200, dlp: 4000, rev: 0.28, echo: 0.12, dust: 0, chords: 'Em Em C D Em Em C B7 Am Em C G Am Em B7 B7'.split(' '), comp: [{ i: 'brass', p: 'x..x..x.....x.x.', v: 0.15 }, { i: 'strings', p: 'x---------------', v: 0.06, oct: 1 }], bass: { p: '1.1.1.1.1.1.1.5.', v: 0.4, i: 'lead' },
    mel: [{ i: 'chip', v: 0.15, div: 2, n: `E5 - B5 - E5 G5 F#5 E5  B4 - E5 - G5 - F#5 E5  C5 - G5 - E5 - C5 -  D5 - A5 - F#5 - D5 -
      E5 - B5 - E5 G5 F#5 E5  G5 - B5 - E6 - D6 B5  C6 - B5 - G5 - E5 -  F#5 - - - D#5 - B4 -
      A5 - - C6 - - E6 -  B5 - - G5 - - E5 -  C6 - - G5 - - E5 -  D6 - - B5 - - G5 -
      C6 - B5 A5 - E5 - A5  B5 - A5 G5 - E5 - G5  F#5 G5 A5 B5 C6 B5 A5 F#5  D#5 - F#5 - B5 - - -` }, { i: 'brass', v: 0.13, div: 2, alt: 2, oct: -1, n: 'E5 - - - - - B4 - E5 - - - - - G5 - C5 - - - - - E5 - D5 - - - - - F#5 - E5 - - - - - B4 - E5 - - - - - G5 - C5 - - - - - E5 - B4 - - - D#5 - F#5 - A4 - - - - - C5 - E5 - - - - - B4 - C5 - - - - - E5 - G4 - - - - - B4 - A4 - - - - - C5 - E5 - - - - - G5 - F#5 - - - D#5 - - - B4 - - - - - - -' }],
    drums: { d_kickB: { p: 'x...x...x...x...', v: 0.32 }, d_snareH: { p: '....x.......x...', v: 0.17 }, d_hat: { p: '..x...x...x...x.', v: 0.1 }, d_orch: { p: 'x.....x.........', v: 0.24 }, d_timp: { p: '............x.xx', v: 0.16 } } },
  credits: { bpm: 156, steps: 16, gain: 0.8, lp: 4800, dlp: 4600, rev: 0.32, echo: 0.12, chords: CH, comp: [{ i: 'brass', p: 'x..x..x...x..x..', v: 0.12 }, { i: 'ep', p: '..x...x...x...x.', v: 0.14 }], bass: { p: '1.1.1.1.1.1.5.1.', v: 0.42, i: 'lead' }, mel: [{ i: 'lead', v: 0.16, div: 2, n: M_A + ' ' + M_B }, { i: 'brass', v: 0.13, div: 2, n: M_A + ' ' + M_B, oct: -1 }, { i: 'chip', v: 0.045, div: 2, n: M_A + ' ' + M_B, oct: 1, alt: 2 }],
    drums: { d_kickB: { p: 'x...x...x...x...', v: 0.33 }, d_snareH: { p: '....x.......x..x', v: 0.16 }, d_openhat: { p: '..x...x...x...x.', v: 0.1 }, d_clapD: { p: '....x.......x...', v: 0.12 }, d_tamb: { p: 'xxxxxxxxxxxxxxxx', v: 0.06 }, d_crash: { p: 'x...............................................................', v: 0.13 } } },
  arcade: { bpm: 168, steps: 16, gain: 0.7, lp: 2800, dlp: 3600, rev: 0.12, echo: 0.1, dust: 0, chords: 'Am F G Am'.split(' '), bass: { p: '1.1.5.1.1.1.5.1.', v: 0.2, i: 'chip' }, mel: [{ i: 'chip', v: 0.09, div: 1, n: 'A4 C5 E5 A5 E5 C5 A4 C5 E5 A5 C6 A5 E5 C5 E5 A5 F4 A4 C5 F5 C5 A4 F4 A4 C5 F5 A5 F5 C5 A4 C5 F5 G4 B4 D5 G5 D5 B4 G4 B4 D5 G5 B5 G5 D5 B4 D5 G5 A4 C5 E5 A5 E5 C5 A4 C5 E5 D5 C5 B4 A4 . A4 .' }], drums: { d_hat: { p: 'x.x.x.x.x.x.x.x.', v: 0.08 }, d_snareH: { p: '....x.......x...', v: 0.11 }, d_kickP: { p: 'x.......x.......', v: 0.2 } } },
};
