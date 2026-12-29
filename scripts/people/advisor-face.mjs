// Keep the crooked smile at the corner of the mouth. The borrowed expression
// also pulls the chin sideways and squints twice (the actor already lowers
// the lids). Work in head space after the advisor's eye enlargement.
export function settleExpression(name, parts, extra) {
  if (name !== 'russ') return;
  const [cx, cy, cz] = extra.eyes[0].at;
  const ease = (lo, hi, x) => {
    const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
    return t * t * (3 - 2 * t);
  };
  for (const piece of [parts.face, parts.lashes]) {
    const p = piece.attributes.position;
    for (const [j, delta] of piece.morphAttributes.position.entries()) {
      const move = extra.moves[j];
      if (move === 'blink') continue;
      for (let i = 0; i < p.count; i++) {
        const y = cy - p.getY(i);
        const chin = ease(0.081, 0.111, y);
        const eye = 1 - ease(0.035, 0.059, Math.hypot(Math.abs(p.getX(i)) - cx, y, p.getZ(i) - cz));
        const squint = ['smile', 'grin', 'sly', 'frown'].includes(move) ? 1 - 0.68 * eye : 1;
        delta.setXYZ(i, delta.getX(i) * (1 - 0.96 * chin), delta.getY(i) * squint, delta.getZ(i) * squint);
      }
    }
  }
}
