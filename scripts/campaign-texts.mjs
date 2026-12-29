// Turns the tables of docs/kampagne/texte.md into code: src/i18n/{de,en}/campaign.js and src/sim/data/lines.js (who says what).
// node scripts/campaign-texts.mjs          tests/sim/texts.test.js proves that they are in step

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url), path = (p) => fileURLToPath(new URL(p, root));

/** Speaker in the document: [key, German, English]; a missing one stops the script. */
export const WHO = {
  Mira: ['mira'], Oda: ['oda'], Bero: ['bero'], Flaum: ['flaum', 'Flaum', 'Fluff'], Ruß: ['russ', 'Ruß', 'Soot'],
  Hromm: ['hromm'], Ioshi: ['ioshi'], Tezca: ['tezca'], Butterblume: ['buttercup', 'Butterblume', 'Buttercup'], Vorzüglich: ['splendid', 'Vorzüglich', 'Splendid'],
  Vetter: ['cousin', 'Vetter', 'Cousin'], Baum: ['tree', 'Baum', 'Tree'], Echo: ['echo'], Pim: ['pim'], Lotte: ['lotte'], Hein: ['hein'],
  Eisnaserin: ['icenose', 'Eisnaserin', 'Icenose woman'], Grit: ['grit'], Ulf: ['ulf'], Jorun: ['jorun'], Enna: ['enna'], Quellwirt: ['bathkeeper', 'Quellwirt', 'Bathkeeper'],
  Kio: ['kio'], Prinzipalin: ['principal', 'Prinzipalin', 'Principal'], Kirschdame: ['cherrylady', 'Kirschdame', 'Cherry lady'],
  Anju: ['anju'], Rako: ['rako'], 'Hauptmann Bo': ['bo', 'Hauptmann Bo', 'Captain Bo'], Nuri: ['nuri'], Umi: ['umi'], 'Bote der Asche': ['herald', 'Bote der Asche', 'Herald of ash'],
  Ixa: ['ixa'], Kolm: ['kolm', 'General Kolm', 'General Kolm'], Sefa: ['sefa'], Pok: ['pok'], Teo: ['teo'],
  Beter: ['worshipper', 'Beter', 'Worshipper'], Mädchen: ['seeker', 'Mädchen', 'Girl'], Frierender: ['shiverer', 'Frierender', 'Villager'], Angler: ['angler', 'Angler', 'Angler'], Wache: ['sentry', 'Wache', 'Guard'],
  Nachbar: ['neighbour', 'Nachbar', 'Neighbour'], Wartender: ['waiter', 'Wartender', 'Waiting man'], Teefrau: ['teatime', 'Teefrau', 'Tea seller'], Schiffer: ['skipper', 'Schiffer', 'Boatman'],
  'Alter Mann': ['oldman', 'Alter Mann', 'Old man'], Bootsführerin: ['boatwoman', 'Bootsführerin', 'Boatwoman'], Dorfbewohner: ['villager', 'Dorfbewohner', 'Villager'], Erzmeister: ['oreMaster', 'Erzmeister', 'Ore master'],
  Fischhändler: ['fishmonger', 'Fischhändler', 'Fishmonger'], 'Frau mit der Schubkarre': ['barrowWoman', 'Frau mit der Schubkarre', 'Woman with the wheelbarrow'], Hafenmeister: ['harbourmaster', 'Hafenmeister', 'Harbourmaster'], Händler: ['trader', 'Händler', 'Trader'],
  Junge: ['boy', 'Junge', 'Boy'], Kind: ['child', 'Kind', 'Child'], Müller: ['miller', 'Müller', 'Miller'], Schreiber: ['scribe', 'Schreiber', 'Scribe'],
  Soldat: ['soldier', 'Soldat', 'Soldier'], 'Stimme der Stadtwache': ['townGuard', 'Stimme der Stadtwache', 'Town guard'], Tänzerin: ['dancer', 'Tänzerin', 'Dancer'], 'Veits Frau': ['veitWife', 'Veits Frau', 'Veit’s wife'],
};

/** @returns {{ id: string, who: string, de: string, en: string }[]} who is '' for titles */
export function readTexts(md) {
  const out = [];
  let head = [];
  for (const row of md.split('\n')) {
    if (!row.startsWith('|')) { head = []; continue; }
    const cells = row.split('|').slice(1, -1).map((c) => c.trim());
    if (!head.length) { head = cells; continue; }
    if (/^:?-+:?$/.test(cells[0])) continue;
    const at = (name) => cells[head.indexOf(name)], who = at('wer');
    if (!at('id') || !at('Deutsch') || !at('English') || cells.length !== head.length) throw new Error(`Incomplete row: ${row}`);
    if (who !== undefined && !WHO[who]) throw new Error(`Unknown speaker ${who} in ${at('id')}`);
    if (out.some((l) => l.id === at('id'))) throw new Error(`Twice: ${at('id')}`);
    out.push({ id: at('id'), who: who === undefined ? '' : WHO[who][0], de: at('Deutsch'), en: at('English') });
  }
  return out;
}

const quote = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const NOTE = '// Made by scripts/campaign-texts.mjs from docs/kampagne/texte.md. Do not edit by hand.\n';

/** @returns {Record<string, string>} file → content */
export function filesOf(md) {
  const all = readTexts(md), dict = (lang, k) => `${NOTE}export default {\n${
    Object.entries(WHO).map(([name, w]) => `  ${quote(`who.${w[0]}`)}: ${quote(w[k] ?? name)},\n`).join('')}${
    all.map((l) => `  ${quote(l.id)}: ${quote(l[lang])},\n`).join('')}};\n`;
  return {
    'src/i18n/de/campaign.js': dict('de', 1), 'src/i18n/en/campaign.js': dict('en', 2),
    'src/sim/data/lines.js': `${NOTE}/** Every spoken line in the order of the document: id → speaker */\nexport const LINES = {\n${all.filter((l) => l.who).map((l) => `  ${quote(l.id)}: ${quote(l.who)},\n`).join('')}};\n`,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = filesOf(readFileSync(path('docs/kampagne/texte.md'), 'utf8'));
  for (const f in files) writeFileSync(path(f), files[f]);
  console.log(`${files['src/sim/data/lines.js'].split('\n').length - 5} lines written`);
}
