// Solid signs of the interface on a 32 × 32 grid, light from the upper left. Classes (styles/main.css): a = lit body, s = its shaded side, w = light, c = accent, k = ink, n = cut out
// down to what lies behind; as, ws, ks, ns = the same as strokes. Everything not listed here is drawn from the lines in icons.js (Icon.vue).

const p = (cls, d, more = '') => `<path class="${cls}" d="${d}"${more ? ` ${more}` : ''}/>`;
const c = (cls, x, y, r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const stroke = (cls, d, w) => p(cls, d, `stroke-width="${w}"`);

const STAR = p('a', 'm16 2 4.3 9 9.7 1.3-7.1 6.8 1.8 9.9L16 24.2 7.3 29l1.8-9.9L2 12.3 11.7 11z') + p('s', 'm16 2 4.3 9 9.7 1.3-7.1 6.8 1.8 9.9L16 24.2z', 'opacity=".6"');
const HOME = p('a', 'M16 3 1.5 15.5 4 18.3l1.5-1.2V29H16z') + p('s', 'm16 3 14.5 12.5-2.5 2.8-1.5-1.2V29H16z') + p('n', 'M12.5 29v-7a3.5 3.5 0 0 1 7 0v7z');
const HAMMER = p('s', 'm13.5 13.3 4.4-4.4 12 12.5a3.1 3.1 0 0 1-4.4 4.4z') + p('a', 'M2.5 13.5 13.6 2.4c3.7-.6 6.9.4 9.6 2.6l-4 1.2 1 3.2-8.3 8.3-2.7-.7-2.3 2.3z');
const TEMPLE = p('a', 'M16 2 2 10v3h28v-3z') + p('s', 'm16 2 14 8v3H16z') + p('a', 'M5 15h4v9H5zM11.7 15h4v9h-4z') + p('s', 'M17 15h4v9h-4zM23 15h4v9h-4zM2 26h28v4H2z');
const SHIELD = p('a', 'M16 2 4 6v9c0 7.5 5 12.5 12 15z') + p('s', 'm16 2 12 4v9c0 7.5-5 12.5-12 15z');
const NOTE = p('a', 'M11 5.5 28 2v5.5L11 11z') + p('s', 'M25 5h3v17h-3z') + p('a', 'M11 8h3v17h-3z') + '<ellipse class="a" cx="9" cy="25" rx="5.5" ry="4.5"/><ellipse class="s" cx="23" cy="22" rx="5.5" ry="4.5"/>';
const MOON = p('a', 'M20.5 3.5a13 13 0 1 0 8 16.5A11 11 0 0 1 20.5 3.5z');
const DROP = p('a', 'M16 1.5C21.5 9 26 14 26 20a10 10 0 0 1-20 0C6 14 10.5 9 16 1.5z') + p('s', 'M16 1.5C21.5 9 26 14 26 20a10 10 0 0 1-10 10z', 'opacity=".75"');
const HEART = p('a', 'M16 29C7.5 22.5 2.5 17.5 2.5 11.5A7 7 0 0 1 16 8a7 7 0 0 1 13.5 3.5c0 6-5 11-13.5 17.5z') + p('s', 'M16 8a7 7 0 0 1 13.5 3.5c0 6-5 11-13.5 17.5z', 'opacity=".6"');
const FIRE = p('a', 'M16 1.5c1 5.5 8.5 9 8.5 17.5a8.5 9.5 0 0 1-17 0c0-4 2-6.5 4-8.5.3 2.5 1.2 3.8 2.7 4.5C13.5 10.5 14 5.5 16 1.5z') + p('n', 'M16 17.5c.5 2.5 3.5 3.7 3.5 7a3.5 4 0 0 1-7 0c0-2.8 2.5-4.5 3.5-7z');
const CRATE = p('a', 'M16 3 4 8.5V23l12 6z') + p('s', 'm16 3 12 5.5V23l-12 6z') + stroke('ns', 'm4 8.5 12 6 12-6M16 14.5V29', 2);
const ROAD = p('a', 'M12 3h4v26H3z') + p('s', 'M16 3h4l9 26H16z') + p('n', 'M14.8 5h2.4l.3 5h-3zM14.3 13h3.4l.3 5.5h-4zM13.8 21.5h4.4l.4 6.5h-5.2z');
const LEAF = p('a', 'M29 4C14 3 5 9 5 18c0 1.8.4 3.4 1.2 4.7C10 16 15 12.5 21 10.5 14.5 14.5 8 20.5 4 28.5l3 1.3c1-2 2-3.7 3.1-5.2C21 28 29 19 29 4z');
const face = (mouth) => c('a', 16, 16, 13.5) + p('s', 'M26.5 7.5A13.5 13.5 0 1 1 7.5 26.5C20 26 27 19 26.5 7.5z', 'opacity=".5"') + c('k', 11.3, 13, 2.1) + c('k', 20.7, 13, 2.1) + mouth;
const man = (x, y, k, cls) => `<g transform="translate(${x} ${y}) scale(${k})">${c(cls, 0, -7, 5.7)}${p(cls, 'M-9.5 12V8.5C-9.5 3-6 0 0 0s9.5 3 9.5 8.5V12z')}</g>`;
/** Five petals: the blossom of the good half of the lion */
const petals = (x, y, r) => [0, 72, 144, 216, 288].map((t) => `<circle class="a" cx="${x}" cy="${y - r}" r="${r * 0.78}" transform="rotate(${t} ${x} ${y})"/>`).join('') + c('n', x, y, r * 0.55);

export const BODIES = {
  // town
  food: p('s', 'M15 13h2v17h-2z') + p('a', 'M16 1c3 3 3 6 0 9-3-3-3-6 0-9zM14.6 14.5C10 14.5 7.5 12 7 7.5c4.5.5 7.2 2.8 7.6 7zM14.6 21.5C10 21.5 7.5 19 7 14.5c4.5.5 7.2 2.8 7.6 7zM14.6 28.5C10 28.5 7.5 26 7 21.5c4.5.5 7.2 2.8 7.6 7z') + p('s', 'M17.4 14.5c4.6 0 7.1-2.5 7.6-7-4.5.5-7.2 2.8-7.6 7zM17.4 21.5c4.6 0 7.1-2.5 7.6-7-4.5.5-7.2 2.8-7.6 7zM17.4 28.5c4.6 0 7.1-2.5 7.6-7-4.5.5-7.2 2.8-7.6 7z'),
  wood: p('a', 'M10 6.5h15.5a6 6 0 0 1 0 12H10z') + p('s', 'M10 14h21.2a6 6 0 0 1-5.7 4.5H10zM6 18.5h15a5.2 5.2 0 0 1 0 10.4H6z') + c('w', 9.5, 12.5, 6) + c('c', 9.5, 12.5, 2.9) + c('w', 6.8, 23.7, 5.2) + c('c', 6.8, 23.7, 2.4),
  ore: p('a', 'M3 21 8 9l9-5 9 6 4 10-6 8H8z') + p('w', 'm8 9 9-5 1 9-7 4z', 'opacity=".75"') + p('s', 'm18 13 8-3 4 10-6 8h-5z') + p('c', 'm11 17 7-4 1 15H8z', 'opacity=".9"'),
  people: man(22, 16, 0.86, 's') + man(11.5, 16, 1, 'a'), bed: p('a', 'M2 6h3.5v12H30v8h-3.5v-3.5h-21V26H2z') + p('s', 'M15 10h9.5a5.5 5.5 0 0 1 5.5 5.5V17H15z') + c('a', 10, 13.2, 3.3),
  mana: p('a', 'M16 1c1.6 9.5 5.5 13.4 15 15-9.5 1.6-13.4 5.5-15 15-1.6-9.5-5.5-13.4-15-15 9.5-1.6 13.4-5.5 15-15z') + p('s', 'M31 16c-9.5 1.6-13.4 5.5-15 15V16z') + p('s', 'M16 16v15C14.4 21.5 10.5 17.6 1 16z', 'opacity=".45"'),
  tribute: c('s', 16, 16, 14) + c('a', 15.3, 15.3, 12.6) + p('w', 'm16 7.5 2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L7.4 13.8l6-.8z'),
  mood0: face(stroke('ks', 'M10 23c2.6-4.5 9.4-4.5 12 0M7.5 8.5l6 1.8M24.5 8.5l-6 1.8', 2.6)), mood1: face(stroke('ks', 'M10.5 22c2.5-2.5 8.5-2.5 11 0', 2.8)), mood2: face(stroke('ks', 'M10.5 21h11', 2.8)), mood3: face(stroke('ks', 'M9.5 18.5c2.8 5 10.2 5 13 0', 2.8)), mood4: face(p('k', 'M8.5 17.5h15c-.8 8.7-14.2 8.7-15 0z')),
  need_food: p('a', 'M5.5 2h2.8v8h1.7V2h2.8v8h1.7V2h2.5v9.5a5.5 5.5 0 0 1-3.3 5V30h-4.9V16.5a5.5 5.5 0 0 1-3.3-5z') + p('s', 'M26.5 2v28h-4.7V19H19C19 9 21.5 2 26.5 2z'), need_home: HOME, need_rest: MOON, need_care: DROP + stroke('ws', 'M10.5 20.5a5.5 5.5 0 0 0 4 5', 2.4), need_fun: NOTE, need_faith: TEMPLE,
  star: STAR, influence: c('a', 16, 16, 14) + c('n', 16, 16, 9.8) + c('s', 16, 16, 5.6), hp: HEART,
  // controls
  sun: c('a', 16, 16, 6.5) + stroke('as', 'M16 2.5v3.5M16 26v3.5M2.5 16H6M26 16h3.5M6.5 6.5 9 9M23 23l2.5 2.5M25.5 6.5 23 9M9 23l-2.5 2.5', 3), moon: MOON, pause: p('a', 'M8 5h4.5a1 1 0 0 1 1 1v20a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM19.5 5H24a1 1 0 0 1 1 1v20a1 1 0 0 1-1 1h-4.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'),
  play: p('a', 'M8 4.5v23a1.3 1.3 0 0 0 2 1.1l17.5-11.5a1.3 1.3 0 0 0 0-2.2L10 3.4a1.3 1.3 0 0 0-2 1.1z'), scroll: p('a', 'M6 2h20v28l-10-6-10 6z') + p('s', 'M16 2h10v28l-10-6z') + stroke('ns', 'm11 13 4 4 7-7.5', 3.2),
  gear: p('a', 'm13.6 2-.7 3.7-2.4 1-3.1-2.1-3.4 3.4 2.1 3.1-1 2.4L2 13.6v4.8l3.7.7 1 2.4-2.1 3.1L8 28l3.1-2.1 2.4 1 .7 3.7h4.8l.7-3.7 2.4-1 3.1 2.1 3.4-3.4-2.1-3.1 1-2.4 3.7-.7v-4.8l-3.7-.7-1-2.4L28.6 8 25.2 4.6l-3.1 2.1-2.4-1L19 2z') + c('n', 16.3, 16.2, 5.2),
  lock: stroke('as', 'M9.5 15v-4a6.5 6.5 0 0 1 13 0v4', 3.6) + p('a', 'M7.5 14h17a2.5 2.5 0 0 1 2.5 2.5v11a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 5 27.5v-11A2.5 2.5 0 0 1 7.5 14z') + c('n', 16, 21, 2.5) + p('n', 'M14.8 21h2.4v5h-2.4z'),
  toFile: p('a', 'M13 3h6v10h6L16 23 7 13h6z') + p('s', 'M3 20h5v5h16v-5h5v10H3z'), fromFile: p('a', 'M13 23h6V13h6L16 3 7 13h6z') + p('s', 'M3 20h5v5h16v-5h5v10H3z'), hammer: HAMMER,
  demolish: p('s', 'M2 26h28v4H2z') + p('a', 'M4 26V14l5 3 3-9 5 6 3-3 2 5v10z') + stroke('as', 'm21 3 8 8M29 3l-8 8', 3.4), several: c('a', 10, 10, 6.5) + c('s', 23, 12, 5.5) + c('a', 15.5, 23, 6.5),
  hand: p('a', 'M9.5 16.5V8a2.3 2.3 0 0 1 4.6 0v-2a2.3 2.3 0 0 1 4.6 0v1.5a2.3 2.3 0 0 1 4.6 0v4a2.2 2.2 0 0 1 4.4 0V20c0 5.5-3.6 9.5-9 9.5-3.8 0-6.3-1.6-8.4-5l-5-8a2.3 2.3 0 0 1 3.7-2.7z') + stroke('ns', 'M14.1 8v7M18.7 7.5V15M23.3 11v4.5', 1.6), flag: p('s', 'M6 2h3.5v28H6z') + p('a', 'M9.5 4c6-3 10.5 3 17.5 0v13c-7 3-11.5-3-17.5 0z'),
  d_blow: p('a', 'M3 13h13.5V8.5A3.5 3.5 0 0 1 20 5h4.5A4.5 4.5 0 0 1 29 9.5V19a7.5 7.5 0 0 1-7.5 7.5H12A5 5 0 0 1 7 22l-4-1z') + stroke('ns', 'M7 17h9.5M7 21.5h9', 2), d_block: SHIELD, d_throw: c('a', 9, 22, 6) + stroke('as', 'M14 16C16 9 21 6 27 8.5M27 8.5 20.5 5M27 8.5l-4 6', 3.4),
  d_special: p('a', 'm16 1 3 9.5 9.5-3-6 8 8 5.5-10 .5L22 31l-6-7-6 7 1.5-9.5-10-.5 8-5.5-6-8 9.5 3z'), paw: '<ellipse class="a" cx="16" cy="21.5" rx="7.5" ry="6.5"/>' + c('a', 6, 14.5, 3) + c('a', 11.7, 8, 3.3) + c('a', 20.3, 8, 3.3) + c('a', 26, 14.5, 3), skip: p('a', 'M4 5.5v21a1 1 0 0 0 1.6.8L15.5 19v7.5a1 1 0 0 0 1.6.8L29 17a1.3 1.3 0 0 0 0-2L17.1 4.7a1 1 0 0 0-1.6.8V13L5.6 4.7A1 1 0 0 0 4 5.5z'),
  // miracles
  m_water: DROP + stroke('ws', 'M10.5 20.5a5.5 5.5 0 0 0 4 5', 2.4), m_heal: HEART + p('n', 'M13.8 11.5h4.4v3.3h3.3v4.4h-3.3v3.3h-4.4v-3.3h-3.3v-4.4h3.3z'), m_shield: p('a', 'M2 25a14 14 0 0 1 28 0z') + p('s', 'M16 11a14 14 0 0 1 14 14H16z', 'opacity=".6"') + stroke('ns', 'M9.5 21a7.5 7.5 0 0 1 5-5.5', 2.4) + p('s', 'M2 26h28v3H2z'), m_fire: FIRE,
  m_lightning: p('a', 'M19 1 6 18h7.5L11 31l15-18.5h-8z') + p('s', 'M18 12.5h8L11 31l2.5-13z', 'opacity=".35"'),
  m_overgrowth: p('a', 'M15 25v-7C5 18 2 11 2 4c9 0 13 5 14 12C16 9 20 3 30 2c0 10-4 15-12 16v7q6 0 10 5H4q4-5 11-5') + p('s', 'M16 17 27 6q-1 9-11 11M14 17 5 8q1 8 9 9'),
  // roles
  free: LEAF, gather: CRATE, build: HAMMER, entertain: NOTE, fight: SHIELD,
  // groups of the build menu
  g_home: HOME, g_supply: CRATE, g_care: HEART, g_faith: TEMPLE, g_decor: petals(16, 11, 6) + p('s', 'M14.8 18h2.4v12h-2.4zM17 28c0-5 3-8 9-8 0 5-3 8-9 8zM15 28c0-5-3-8-9-8 0 5 3 8 9 8z'), g_dread: FIRE, g_war: SHIELD, g_ways: ROAD,
  road: ROAD, unroad: p('a', 'M12 3h8l3.5 10H17l-3 3 3 3-6 10H3z') + stroke('as', 'm20 20 9 9M29 20l-9 9', 3.4),
  siren: p('a', 'M16 2c5 2 7 7 6.5 12-.4 5-3 9.5-6.5 14-3.5-4.5-6.1-9-6.5-14C9 9 11 4 16 2z') + p('s', 'M16 2c5 2 7 7 6.5 12-.4 5-3 9.5-6.5 14z') + stroke('as', 'M5.5 10c-2 4-2 8 0 12M26.5 10c2 4 2 8 0 12', 3) + p('n', 'M16 8c1.7 1.2 2.4 3.4 2.2 6-.2 2.4-1 4.6-2.2 6.6-1.2-2-2-4.2-2.2-6.6-.2-2.6.5-4.8 2.2-6z'),
  earthquake: p('a', 'M2 28V10h9l3 6-3 4.5 3.5 7.500z') + p('s', 'M30 28V10h-8.500L19 15l3 5-2.5 8z') + p('a', 'M2 4h8l2 3H2zM21 4h9v3H20z'),
  hailstorm: p('a', 'M7 16a6 6 0 1 1 2-12 8 8 0 0 1 14 4 4 4 0 1 1 2 8z') + p('s', 'M7 18l4 4-4 4-4-4zM16 21l4 5-4 5-4-5zM25 18l4 4-4 4-4-4z'),
  worldtree: p('a', 'M7 19a6 6 0 0 1 1-12 9 9 0 0 1 16 0 6 6 0 0 1 1 12H7zM14 20h4l1 5 7 5H6l7-5z') + stroke('n', 'M16 21V9M9 12l7 6 7-6', 2.6),
  centre: p('s', 'M14.5 2h2v12h-2z') + p('a', 'M16.5 3 25 5.5 16.5 9zM9 14h14v5h4v11H5V19h4z') + p('n', 'M13 30v-5a3 3 0 0 1 6 0v5z'),
  net_gift: p('a', 'M2.5 9h27v6h-27zM4 16h24v13H4z') + p('n', 'M14 9h4v20h-4z') + stroke('as', 'M16 8.5C10 9 7.5 6.5 9 4.2S15 4 16 8.5c1-4.5 5.5-6.6 7-4.3S22 9 16 8.5z', 2.6),
};

/** Directions and marks: they are strokes by nature, and get a strong one */
export const STROKES = new Set(['check', 'close', 'turnLeft', 'turnRight', 'repeat', 'up', 'down', 'right', 'push', 'blanket', 'sign', 'target', 'link', 'merge', 'net_slow', 'net_away']);
