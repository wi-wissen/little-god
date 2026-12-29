// A woman of the Ash of 42 years: head of her own (women-heads.mjs), short black curls with grey, shells in her ears. Poncho, mantle and robe of the stargazer in ochre and dark red, a thick wound scarf up to the neck and shells on it.
import { SHEET as STARGAZER } from './ash-stargazer.mjs';
import { tailor } from './parts-dress.mjs';
import { refit } from './refit.mjs';
import { onHead, womanHead } from './women-heads.mjs';

const NAME = 'ash-shellwife', SIZE = 0.965, EYE = 1.557, MID = 0.043;
const BODY = refit(STARGAZER.body, { size: SIZE, without: ['necklace', 'sphere', 'sticks', 'feathers', 'drops', 'pouch', 'tattoo'], change: (b) => {
  const g = b.garments, w = g.wear, { at, k } = onHead(b, EYE, MID, NAME), y = (v) => at([0, v, 0])[1], z = (v) => at([0, 0, v])[2], n = (v) => v * k; w.layer = w.layer.filter((l) => l.part !== 'fall');
  // the scarf: three rolls, its picture comes from the head sheet
  w.scarf = { rolls: [{ half: n(232), y: [y(800), y(752), y(738)], z: [z(792), z(400)], thick: n(30), high: n(44), lean: 0.006 }, { half: n(192), y: [y(765), y(715), y(700)], z: [z(765), z(430)], thick: n(28), high: n(42), turn: 2, lean: -0.004 }, { half: n(146), y: [y(728), y(680), y(664)], z: [z(735), z(478)], thick: n(23), high: n(38), turn: 1 }] };
  // a closed shirt under scarf and poncho
  w.layer.push({ part: 'neckband', dye: 'collarBand', box: 'collarBand', span: [-180, 180], top: [[0, 134], [180, 134]], hem: [[0, 216], [14, 206], [32, 180], [52, 168], [90, 164], [180, 165]], half: [[132, 27], [138, 28], [148, 34], [158, 44], [170, 54], [190, 62], [225, 68]], back: [[138, 380], [148, 378], [158, 372], [170, 366], [225, 362]], front: [[130, 416], [138, 420], [148, 425], [158, 432], [170, 439], [190, 448], [225, 455]], off: 0.007, folds: 0.003, count: 9, cols: 60, rows: 12 });
  w.shells = { list: [[-196, 850, 15, 24, 14], [-128, 872, 16, 26, 8], [-62, 886, 17, 28, 4], [6, 892, 18, 30, 180], [74, 886, 17, 28, -4], [140, 872, 16, 26, -8], [206, 850, 15, 24, -14]].map(([x, v, a, c, t]) => [b.front + n(x), y(v), n(a), n(c), t]), cord: [[-200, 824], [-150, 839], [-60, 854], [6, 858], [74, 854], [160, 839], [210, 824]].map(([x, v]) => [b.front + n(x), y(v)]), cordWide: 2, cordBox: 'scroll' };
  b.boxes.scarf = b.boxes.fall; delete b.boxes.fall; delete b.boxes.feathers; b.flat = { ...b.flat, collarBand: [.30, .10, .075], boots: [.17, .10, .065], shell: [1.12, .84, .62], ink: [.16, .10, .08], scroll: [.52, .30, .12] };
  b.cold = { ...b.cold, scarf: [.075, .085, .17], shell: [.52, .52, .56], ink: [.05, .05, .07] }; b.few = { ...b.few, scarf: 3000, poncho: 6100, mantle: 2600, neckband: 700, shells: 700, jewels: 420 }; b.round = { ...b.round, scarf: 0.03 }; b.flatter = { ...b.flatter, scarf: 0.15 };
  b.near = { scarf: { front: [[[235, 655], [320, 648], [330, 668], [400, 692], [460, 710], [530, 768], [560, 742], [565, 655], [640, 668], [655, 700], [715, 705], [725, 770], [720, 790], [140, 790], [150, 740], [200, 710]]], side: [[[330, 725], [420, 665], [500, 655], [610, 668], [700, 712], [740, 740], [800, 790], [335, 790]]], three: [[[115, 770], [160, 735], [175, 710], [225, 670], [300, 670], [385, 690], [460, 730], [510, 768], [530, 705], [590, 722], [600, 745], [650, 770], [660, 790], [95, 790]]], back: [[[130, 770], [170, 700], [245, 690], [255, 655], [330, 645], [560, 645], [635, 655], [645, 690], [700, 700], [770, 780], [770, 790], [130, 790]]] } };
  b.cream = { ...b.cream, scarf: [.55, .75] }; delete b.pale.poncho; b.boxes.curl = [1740, 940, 120, 100]; b.flat.curl = [.300, .265, .255]; b.cold.gold = [.48, .36, .19]; b.cold.curl = [.225, .193, .182]; b.cold.shell = [.80, .72, .62]; b.few.locks = 3400; b.strands = { ...b.strands, curl: [2, 5] };
  b.vines = [{ box: 'poncho', line: [[0, .52], [1, .52]], gems: 30, size: 66, wide: 6 }, ...[.42, .62, .80, .96].map((v) => ({ box: 'poncho', line: [[0, v], [1, v]], size: 6, plain: true })), { box: 'poncho', line: [[0, .88], [1, .88]], gems: 44, size: 56, wide: 6 }, { box: 'mantle', line: [[.02, .93], [.98, .93]], size: 5, plain: true }];
  b.coldFrom = { ...b.coldFrom, scarf: b.coldFrom.poncho };
  b.dresses = { 'ash-shellwife-ochre': { poncho: [.56, .33, .115], mantle: [.34, .105, .075], sleeves: [.40, .135, .09], skirt: [.36, .22, .14], stole: [.40, .15, .09] } };
  // cowries in her ears
  b.extra = (kit) => { const t = tailor(kit), S = kit.spec.sheet, shell = { box: b.boxes.shell, dye: 'shell' }, gold = { box: b.boxes.gold, dye: 'gold', kind: 'leather' }, dark = { box: b.boxes.ink, dye: 'ink' };
    for (const s of [1, -1]) { const [x, , l] = t.lobe(s, [S.F(526), S.Z(560)]), c = [x + s * 0.006, S.F(590), l + 0.003], turn = s * 0.55; t.rope('jewels', [[x, S.F(524), l + 0.004], [x + s * 0.004, S.F(540), l + 0.004], [c[0], S.F(557), c[2]]], 0.0016, t.head, { ...gold, n: 6, sides: 5 }); t.ball('jewels', c, 0.0118, t.head, { ...shell, kind: 'skin', tall: 1.5, flat: 0.62, turnY: turn, cols: 12, rows: 8 });
      const d = [Math.sin(turn), 0, Math.cos(turn)], q = 0.0118 * 0.62; t.rope('jewels', [[c[0] + d[0] * q * 0.75, c[1] + 0.012, c[2] + d[2] * q * 0.75], [c[0] + d[0] * (q + 0.0004), c[1], c[2] + d[2] * (q + 0.0004)], [c[0] + d[0] * q * 0.75, c[1] - 0.012, c[2] + d[2] * q * 0.75]], (v) => 0.0004 + 0.0012 * Math.sin(Math.PI * v), t.head, { ...dark, n: 8, sides: 5 }); }
    // round curls over the lower rim of the hair, by the outline of the side and back view: [y, half width, back edge]
    const px = S.X(1), W = [[520, 206, 344], [546, 180, 358], [570, 158, 376], [594, 136, 408]];
    W.forEach(([y, wide, back], row) => { const end = row < 1 ? 1.2 : 1.36, n = Math.round(wide * end * 2 / 33); for (let i = 0; i <= n; i++) {
      const a = (i / n * 2 - 1) * end + 0.05 * Math.sin(i * 7 + row * 3), r = (0.0112 + 0.0022 * Math.sin(i * 5.3 + row * 2.1)), c = [Math.sin(a) * (wide - 14) * px, S.F(y + 6 * Math.sin(i * 3.7 + row)), S.Z(534 - (534 - back - 14) * Math.cos(a))], out = [Math.sin(a), -0.15, -Math.cos(a)], e = [Math.cos(a), 0, Math.sin(a)], q0 = i * 2.4 + row;
      t.rope('locks', Array.from({ length: 9 }, (_, j) => { const w = q0 + j / 8 * 7.4, q = r * (1 - 0.055 * j); return [0, 1, 2].map((m) => c[m] + e[m] * Math.cos(w) * q + (m === 1 ? Math.sin(w) * q : 0) + out[m] * (0.004 + 0.0008 * j)); }), (v) => 0.0052 * (1 - 0.55 * v), t.head, { box: b.boxes.curl, dye: 'curl', kind: 'crest', n: 9, sides: 4 }); } });
    return {}; };
} });
export const SHEET = womanHead(NAME, { body: BODY, eye: EYE, mid: MID });
