// Icone SVG disegnate a mano: niente emoji, niente font esterni.
const s = (b: string, c = 'currentColor') => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
export const ICON = {
  skull: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 2C6.6 2 3 5.7 3 10.4c0 3 1.5 5 3.4 6.2V20c0 .9.7 1.6 1.6 1.6h8c.9 0 1.6-.7 1.6-1.6v-3.4c1.9-1.2 3.4-3.2 3.4-6.2C21 5.7 17.400 2 12 2Z"/><circle cx="8.400" cy="11" r="2.300" fill="#0b0b0e"/><circle cx="15.600" cy="11" r="2.300" fill="#0b0b0e"/><path d="m12 13.600-1.300 2.500h2.600z" fill="#0b0b0e"/><path d="M9.800 18.400v3M14.200 18.400v3" stroke="#0b0b0e" stroke-width="1.300"/></svg>',
  menu: s('<path d="M12 3.500c-1.500 0-2.500 1-2.500 2.300 0 1.700 2.500 1.900 2.500 3.700v1L3.600 16.300c-1.200.8-.6 2.700.8 2.700h15.200c1.400 0 2-1.900.8-2.700L12 10.500"/>'),
  skip: s('<path d="M5 6l6 6-6 6M13 6l6 6-6 6"/>'),
  home: s('<path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10.500V19h11v-8.500"/><path d="M10.500 19v-4.500h3V19"/>'),
  jump: s('<path d="M12 19V6M6 11.500 12 5l6 6.500"/><path d="M7 21h10"/>'),
  use: s('<path d="M5 21V8.500A3.500 3.500 0 0 1 8.500 5H20"/><path d="M5 21v-5" stroke-width="5"/>'),
  act: s('<path d="M9 11V4.700a1.700 1.700 0 0 1 3.400 0V10l5 1c1.300.3 2.100 1.400 1.900 2.700l-.9 5A2.800 2.800 0 0 1 15.700 21H11c-1 0-1.900-.5-2.400-1.300L5 14.200c-.8-1.200.9-2.700 2.100-1.700L9 14"/>'),
  power: s('<path d="M4 8h16v3H4zM6 11l-1 9M18 11l1 9M8 11l0 5M16 11v5"/>'),
};
