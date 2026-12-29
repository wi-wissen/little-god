// The clothes of a finished person for another one: the same drawing of the body with another scale, without some parts, with a few changed numbers.
// Together with relative.mjs (the head) a new villager is a file of a few lines; see fjell-herder.mjs.

/**
 * @param {any} B BODY of a finished person
 * @param {{ size?: number, without?: string[], change?: (b: any) => void }} o size: 1 = as tall as the source; without: names in garments.wear; change: last corrections on the finished numbers
 */
export function refit(B, { size = 1, without = [], change }) {
  const b = structuredClone(B); b.k *= size; b.middle *= size; for (const v of b.views) v.k *= size;
  for (const n of without) delete b.garments.wear[n];
  change?.(b); return b;
}

/**
 * A closed under collar with a clean edge over a crossed shirt, for the calligrapher's robe on another neck. Points of his body sheet, half widths and depths in metres.
 * @param {any} b BODY @param {{ open: number, off?: number, yoke?: number, wide: number[], back: number[], front: number[] }} o open: half of the neck opening in points; yoke: metres the cloth at the nape comes closer to a slighter back; wide, back, front: at the heights 90, 102, 116 and 132
 */
export function underCollar(b, { open, off = 0.002, yoke = 0, wide, back, front }) {
  const at = (l, m = (v) => v / b.k) => [90, 102, 116, 132].map((y, i) => [y, m(l[i])]), z = (m) => b.side + m / b.k, g = b.garments, layers = [g.wear.layer].flat(), vest = layers[0], more = Math.max(0, 0.017 - vest.off); for (const l of layers) { l.off += more; if (l.part === 'yoke') l.back = l.back.map(([y, z]) => [y, z + yoke / b.k * Math.min(1, (y - 88) / 30)]); } g.collar.half = open; g.collar.within = open * 1.5;
  g.wear.layer = [...layers, { part: 'neckband', dye: 'collarBand', box: 'collarBand', span: [-180, 180], top: [[0, 110], [60, 101], [180, 90]], hem: [[0, 132], [60, 124], [180, 114]], half: at(wide), back: at(back, z), front: at(front, z), off, folds: 0.001, cols: 60, rows: 6 }];
}
