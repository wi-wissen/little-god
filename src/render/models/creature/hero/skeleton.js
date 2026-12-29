// The one skeleton of all rebuilt creatures, shared by the scripts that bake them and by the game.
// Rest pose: half way between standing upright and on four legs. The spine leans forward by 45°, all limbs hang down, the face looks ahead (+z).
// So neither posture bends the skin by more than 45°. Every bone is unrotated at rest. Joints of the three ages differ, directions do not.

const side = (s) => ({ [`arm${s}`]: 'chest', [`fore${s}`]: `arm${s}`, [`hand${s}`]: `fore${s}`, [`fing${s}`]: `hand${s}`, [`leg${s}`]: 'hips', [`shin${s}`]: `leg${s}`, [`foot${s}`]: `shin${s}`, [`toe${s}`]: `foot${s}`, [`ear${s}`]: 'head' });
/** bone → parent, parents first */
export const PARENT = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', ...side('L'), ...side('R'), tail1: 'hips', tail2: 'tail1', tail3: 'tail2', tail4: 'tail3', tail5: 'tail4' };
export const BONES = Object.keys(PARENT);
/** The joint that gives a bone its direction; `…Tip` are measured ends without a bone. */
export const NEXT = { hips: 'spine', spine: 'chest', chest: 'neck', neck: 'head', arm: 'fore', fore: 'hand', hand: 'fing', fing: 'fingTip', leg: 'shin', shin: 'foot', foot: 'toe', toe: 'toeTip', tail1: 'tail2', tail2: 'tail3', tail3: 'tail4', tail4: 'tail5', tail5: 'tailTip' };
/** Directions at rest (left side; the right one is mirrored) */
export const REST = { hips: [0, 0.707, 0.707], spine: [0, 0.707, 0.707], chest: [0, 0.707, 0.707], neck: [0, 0.87, 0.5], arm: [0.22, -0.94, -0.26], fore: [0.06, -0.96, 0.26], hand: [0, -0.77, 0.64], fing: [0, -0.77, 0.64], leg: [0.1, -0.9, 0.42], shin: [0, -0.84, -0.54], foot: [0.06, -0.93, 0.36], toe: [0, -0.05, 1], tail1: [0, -0.5, -0.87], tail2: [0, -0.5, -0.87], tail3: [0, -0.5, -0.87], tail4: [0, -0.5, -0.87], tail5: [0, -0.5, -0.87] };
/** Lean of the spine at rest, radians from upright */
export const LEAN = Math.PI / 4;
/** Growth at which the drawings of the three ages lie */
export const AGES = [0, 0.45, 1];
/** Shares of the three ages at a growth 0..1, soft at the drawn ages. @returns {[number, number, number]} */
export function shares(g) { const k = Math.min(1, Math.max(0, g)); if (k <= AGES[1]) { const t = k / AGES[1]; return [1 - t, t, 0]; } const t = (k - AGES[1]) / (1 - AGES[1]); return [0, 1 - t, t]; }
