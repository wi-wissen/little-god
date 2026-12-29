// Tools of the editor as buttons: what each one hands to the EditorView, and which settings it has. The names are in i18n
// under editor.tool.<id>.

/** Width in m: [least, most, first]; strength 1 … 5 */
const wide = (least, most, first) => ({ r: [least, most, first] }), brush = { ...wide(4, 48, 18), strength: 3 };
export const TOOLS = {
  ground: [
    { id: 'land', ...brush, r: [16, 48, 40] }, { id: 'raise', ...brush }, { id: 'lower', ...brush }, { id: 'smooth', ...brush }, { id: 'level', ...brush }, { id: 'shore', ...brush, r: [8, 48, 26] },
    { id: 'river', ...wide(3, 20, 6), asks: ['bed'] }, { id: 'path', ...wide(1, 4, 1.5) }, { id: 'road', ...wide(1, 5, 2) }, { id: 'wipe', ...wide(1, 12, 3) },
  ].map((t) => ({ ...t, make: (s) => ({ kind: 'brush', name: t.id, r: s.r, strength: s.strength, dry: s.bed === 'dry' }) })),
  things: [
    { id: 'home', asks: ['people', 'size'], make: (s) => put({ kind: 'town', god: 0, size: s.size, people: s.people }) },
    { id: 'village', asks: ['people', 'size'], make: (s) => put({ kind: 'town', god: -1, size: s.size, people: s.people }) },
    { id: 'rival', asks: ['size'], make: (s) => put({ kind: 'town', god: 1, size: s.size }) },
    { id: 'grove', ...wide(6, 40, 16), asks: ['species'], make: (s) => ({ kind: 'sow', what: 'tree', species: s.species, r: s.r }) },
    { id: 'tree', asks: ['species'], make: (s) => put({ kind: 'tree', species: s.species, size: 900 }) },
    { id: 'rocks', ...wide(6, 40, 14), make: (s) => ({ kind: 'sow', what: 'rock', r: s.r }) },
    { id: 'rock', make: () => put({ kind: 'rock', size: 1000 }) },
    { id: 'clear', ...wide(4, 40, 14), make: (s) => ({ kind: 'clear', r: s.r }) },
    { id: 'sheep', make: () => put({ kind: 'herd', species: 'sheep' }) },
    { id: 'deer', make: () => put({ kind: 'herd', species: 'deer' }) },
    { id: 'relic', make: () => put({ kind: 'relic' }) },
    { id: 'place', make: () => put({ kind: 'place' }) },
    { id: 'boat', make: () => put({ kind: 'prop', type: 'boat', rot: 0 }) },
  ],
};
const put = (what) => ({ kind: 'put', what });
/** The parts of the editor */
export const PARTS = ['ground', 'things', 'land', 'story'];
export const toolOf = (id) => TOOLS.ground.find((t) => t.id === id) ?? TOOLS.things.find((t) => t.id === id) ?? null;
/** Settings a tool begins with */
export const settingsOf = (t) => ({ r: t.r?.[2] ?? 0, strength: t.strength ?? 0, people: 'lindra', size: 'medium', species: 'oak', bed: 'wet' });
