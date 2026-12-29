// Height of the walkway of a wall in metres above its foot: the walls of the design session have it there.

const HIGH = { wall: 5, strongWall: 7, gate: 5 };

/** @param {any} b wall or gate @returns {number} metres */
export const walkway = (b) => (b.site ? 0 : HIGH[b.type] ?? 0);
