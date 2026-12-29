// Writes scripts/play/along.js anew: plays the walkthrough of all eight lands one after the other (seed 1), each with the creature the last one
// has left, and notes what it has become. After every change to the creature: node scripts/play/grow-along.mjs (some minutes of computing).

import { readFileSync, writeFileSync } from 'node:fs';
import { carryOver } from '../../src/sim/systems/goals/carry.js';
import { ALONG } from './along.js';

const FILE = new URL('./along.js', import.meta.url), KEYS = Object.keys(ALONG.good[2]), out = { good: {}, evil: {} };
const text = (v) => (Array.isArray(v) ? `[${v.map(text).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, w]) => `${/^\w+$/.test(k) ? k : `'${k}'`}: ${text(w)}`).join(', ')} }`.replace('{  }', '{}') : typeof v === 'string' ? `'${v}'` : String(v));
for (const side of ['good', 'evil']) {
  let creature;
  for (let n = 1; n <= 7; n++) {
    const guide = await import(`./guide${n}.js`), start = guide[`FROM${n}`]?.[side], evil = side === 'evil';
    const p = guide[`playGuide${n}`]({ evil, seed: 1, ...(creature && start ? { from: { ...start, creature } } : {}) });
    if (p.sim.sys.goals.result !== 'won') throw new Error(`Land ${n}, ${side}: not won`);
    const { creature: c } = carryOver(p.sim);
    creature = Object.fromEntries(KEYS.filter((k) => c[k] !== undefined).map((k) => [k, c[k]]));
    out[side][n + 1] = creature;
    console.log(side, n, Math.round(p.sim.tick / 600), 'min, grow', c.grow, 'trust', c.trust, 'align', c.align);
  }
}
const old = readFileSync(FILE, 'utf8'), head = old.slice(0, old.indexOf('export const ALONG'));
writeFileSync(FILE, `${head}export const ALONG = {\n${Object.entries(out).map(([side, lands]) => `  ${side}: {\n${Object.entries(lands).map(([n, c]) => `    ${n}: ${text(c)},`).join('\n')}\n  },`).join('\n')}\n};\n`);
