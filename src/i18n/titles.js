// The feed builds the name of a quest from land and id: quest.beach.q1. These keys point to the titles of the document (l1.q1.name).

const LANDS = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'];
/** @param {Record<string, string>} lines */
export function titles(lines) {
  const out = {};
  for (const k in lines) { const m = /^l(\d)\.(\w+)\.name$/.exec(k); if (m) out[`quest.${LANDS[m[1] - 1]}.${m[2]}`] = lines[k]; }
  return out;
}
