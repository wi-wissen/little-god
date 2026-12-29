// A woman of Fjell of 45 years: head of her own (women-heads.mjs) with the crown of plaits. The dress of the shepherdess with a moss green cloak, embroidered with leaves of gold, fur over it and a dark green collar.
import { SHEET as SHEPHERDESS } from './fjell-shepherdess.mjs';
import { tailor } from './parts-dress.mjs';
import { refit } from './refit.mjs';
import { onHead, womanHead } from './women-heads.mjs';

const NAME = 'fjell-steadwife', SIZE = 0.985, EYE = 1.541, MID = 0.012;
const BODY = refit(SHEPHERDESS.body, { size: SIZE, without: ['pouch'], change: (b) => {
  const g = b.garments, w = g.wear, h = onHead(b, EYE, MID, NAME); w.brooch = w.brooch.filter((q) => !q.at).map((q) => ({ ...q, z: q.z - 10 })); delete g.ribbons;
  // crossed collar up to the neck
  w.layer = [{ part: 'neckband', dye: 'collarBand', box: 'collarBand', span: [-180, 180], top: h.turn([[0, 762], [16, 742], [40, 698], [70, 660], [110, 645], [180, 638]]), hem: h.turn([[0, 960], [30, 950], [60, 880], [100, 800], [180, 770]]), half: h.half([[630, 122], [660, 156], [690, 196], [720, 238], [760, 276], [800, 296], [860, 305], [960, 305]]), back: h.deep([[630, 488], [670, 476], [720, 450], [790, 420]]), front: h.deep([[630, 734], [670, 736], [700, 744], [740, 762], [790, 790], [860, 826], [960, 852]]), off: 0.007, folds: 0.002, count: 7, cols: 70, rows: 10 },
    // fur between the mantle and the collar
    { part: 'fur', dye: 'fur', box: 'fur3', span: [-180, 180], top: h.turn([[0, 838], [14, 796], [30, 712], [52, 656], [90, 640], [180, 634]]), hem: h.turn([[0, 905], [25, 880], [50, 846], [90, 812], [130, 796], [180, 780]]), half: h.half([[636, 116], [660, 146], [680, 200], [705, 272], [740, 336], [790, 384], [880, 400]]), back: h.deep([[640, 474], [670, 456], [710, 428], [760, 400]]), front: h.deep([[640, 736], [700, 760], [750, 788], [800, 816], [860, 850], [920, 872]]), off: 0.021, folds: 0.004, count: 13, cols: 72, rows: 8 }];
  { const f = w.tufts; f.half = [[96, 18], [101, 25], [106, 34], [112, 46], [118, 57], ...f.half.slice(4)]; f.back = [[96, 712], ...f.back.slice(1)]; f.front = [[96, 756], [103, 760], [111, 765], [119, 768], [128, 770], ...f.front.slice(4)]; f.top = [[0, 122], [0.08, 110], [0.2, 101], [0.5, 97], [0.8, 101], [0.92, 110], [1, 122]]; } // the fur closes at the collar
  b.boxes.collarBand = [1396, 1434, 400, 180]; delete b.boxes.ribbons; b.boxes.fur3 = [1396, 1890, 640, 146]; delete b.boxes.pouch; b.flat = { ...b.flat, collarBand: [.115, .135, .10], gold: [.52, .36, .15] }; b.boxes.gold = [1396, 1622, 60, 60];
  b.cold = { ...b.cold, collarBand: [.05, .055, .10], gold: [.46, .32, .14] }; b.few = { ...b.few, neckband: 900, jewels: 260, cloak: 7200, bodice: 2600, fur: 8000 }; b.fringe = { ...b.fringe }; delete b.fringe.cloak; b.fringe.fur3 = [.24, 56]; b.tufts = [...b.tufts, 'fur3']; b.ends = ['fur0', 'fur1', 'fur2', 'fur3']; b.soft = { cloak: 0.35, cowl: 0.4 };
  b.coldFrom = { ...b.coldFrom, collarBand: b.coldFrom.cowl };
  b.vines = [{ box: 'cloak', line: [[.015, .885], [.985, .885]], size: 58 }, { box: 'cloak', line: [[.01, .955], [.99, .955]], size: 6, plain: true }, { box: 'cloak', line: [[.01, .815], [.99, .815]], size: 4, plain: true }, { box: 'cowl', line: [[.02, .84], [.98, .84]], size: 36 }, { box: 'cowl', line: [[.01, .95], [.99, .95]], size: 5, plain: true }, { box: 'collarBand', line: [[.01, .1], [.99, .1]], size: 20 }];
  b.stitch = { cloak: [.62, .47, .24], cowl: [.62, .47, .24], collarBand: [.50, .40, .22] };
  b.dresses = { 'fjell-steadwife-moss': { cloak: [.215, .215, .125], cowl: [.225, .225, .135], skirt: [.25, .17, .125], bodice: [.24, .13, .09], bodiceBack: [.24, .13, .09], sleeves: [.40, .33, .25], blouse: [.40, .33, .25] } };
  b.extra = (kit) => { const t = tailor(kit), S = kit.spec.sheet, gold = { box: b.boxes.gold, dye: 'gold', kind: 'leather' };
    for (const s of [1, -1]) { const [x, , l] = t.lobe(s, [S.F(520), S.Z(585)]), c = [x + s * 0.004, S.F(564), l + 0.002]; t.rope('jewels', [[x, S.F(517), l + 0.003], [c[0], S.F(530), l + 0.003], [c[0], S.F(543), c[2]]], 0.0012, t.head, { ...gold, n: 5, sides: 5 }); t.lathe('jewels', c, [[0.0115, 0.0008], [0.004, 0.0042], [0, 0.0050], [-0.006, 0.0040], [-0.0165, 0.0006]], t.head, { ...gold, cols: 8, flat: 0.5, turnY: s * 0.5 }); }
    return {}; };
} });
export const SHEET = womanHead(NAME, { body: BODY, eye: EYE, mid: MID });
