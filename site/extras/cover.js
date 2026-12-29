// The cover for a DVD case to print at home: outside with front, spine and back, inside one picture. scripts/site/extras.mjs makes the PDF from it.
//   A4 across, 273 × 183 mm when cut, 3 mm of picture beyond the cut. Lengths in mm.

import { BRAND } from '../../src/brand.js';
import { esc } from '../html.js';

export const SIZE = { page: [297, 210], cut: [273, 183], spine: 14, bleed: 3 };
const [PW, PH] = SIZE.page, [W, H] = SIZE.cut, B = SIZE.bleed, X = (PW - W) / 2, Y = (PH - H) / 2, SIDE = (W - SIZE.spine) / 2;

const TEXT = {
  de: {
    h: 'Was für ein Gott wirst du?', story: 'Bring dein Volk nach Hause', s: 'Vor vierzig Jahren verschwand der Gott von Lindra, und der Vulkan über der Stadt begann zu rauchen. Die Menschen flohen mit ihren Booten übers Meer. Jetzt haben sie einen neuen Gott: dich. Führe das Mädchen Mira und ihr Volk durch acht Länder zurück in ihre Heimat.', p: 'Hilf den Menschen oder mach ihnen Angst. Neben dir wächst ein Tier heran, das alles von dir hat.',
    list: ['Acht Länder, vier Völker, drei schlecht gelaunte Götter', 'Fünf Kreaturen, die lernen, was du ihnen durchgehen lässt', 'Wunder, die du mit der Hand in die Luft malst', 'Zwei Ratgeber, die sich nie einig sind'],
    need: 'Systemanforderungen', needs: 'Ein Browser und ein Gewissen. Das Gewissen darf auch fehlen.', made: 'Hülle zum Selberdrucken. Nicht zum Verkauf.', pics: 'Alle Bilder: aus dem Spiel, mit Hilfe von KI entstanden.',
    print: (n) => `Auf A4 quer drucken, Größe 100 % („Tatsächliche Größe“). An den Strichen schneiden, an den gestrichelten falten. Seite ${n} von 2`, out: 'außen', in: 'innen',
  },
  en: {
    h: 'What kind of god will you be?', story: 'Bring your people home', s: 'Forty years ago the god of Lindra disappeared, and the volcano above the city began to smoke. The people fled across the sea in their boats. Now they have a new god: you. Lead the girl Mira and her people through eight lands, back to their home.', p: 'Help the people or frighten them. Beside you an animal grows up that takes after you in everything.',
    list: ['Eight lands, four peoples, three grumpy gods', 'Five creatures that learn what you let them get away with', 'Miracles you draw in the air by hand', 'Two advisors who never agree'],
    need: 'System requirements', needs: 'A browser and a conscience. The conscience is optional.', made: 'A cover to print yourself. Not for sale.', pics: 'All pictures: from the game, made with the help of AI.',
    print: (n) => `Print on A4 landscape at 100% (“actual size”). Cut along the solid marks, fold at the dashed ones. Page ${n} of 2`, out: 'outside', in: 'inside',
  },
};

/** Lines for cutting and folding, outside the picture */
const marks = () => {
  const far = B + 1, long = 5, line = (x1, y1, x2, y2, fold) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${fold ? ' stroke-dasharray="1 .7"' : ''}/>`;
  const up = (x, fold) => line(x, Y - far, x, Y - far - long, fold) + line(x, Y + H + far, x, Y + H + far + long, fold), over = (y) => line(X - far, y, X - far - long, y) + line(X + W + far, y, X + W + far + long, y);
  return `<svg class="marks" viewBox="0 0 ${PW} ${PH}" stroke="#000" stroke-width=".2">${up(X)}${up(X + W)}${up(X + SIDE, true)}${up(X + SIDE + SIZE.spine, true)}${over(Y)}${over(Y + H)}</svg>`;
};
const page = (n, t, side, inner) => `<section class="sheet"><div class="art">${inner}</div>${marks()}<p class="print">${esc(BRAND.name)}, ${t[side]}. ${t.print(n)}</p></section>`;

/** @param {'de'|'en'} lang @param {{ front: string, inside: string, back: string, logo: string, lion: string, shots: string[], row: string, fonts: string, author: string }} f addresses of the files */
export function cover(lang, f) {
  const t = TEXT[lang];
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(BRAND.name)}</title><style>${f.fonts}
@page { size: ${PW}mm ${PH}mm; margin: 0; } * { box-sizing: border-box; margin: 0; } body { font: 400 8.9pt/1.42 'Figtree'; color: #fdf8ec; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { position: relative; width: ${PW}mm; height: ${PH}mm; overflow: hidden; break-after: page; background: #fff; } .sheet:last-child { break-after: auto; }
.art { position: absolute; left: ${X - B}mm; top: ${Y - B}mm; width: ${W + 2 * B}mm; height: ${H + 2 * B}mm; overflow: hidden; background: #1d1f24; } .art > * { position: absolute; top: 0; height: 100%; }
.marks { position: absolute; inset: 0; width: 100%; height: 100%; } .print { position: absolute; left: ${X + 6}mm; bottom: 1.6mm; font-size: 5.6pt; color: #444; }
.front { right: 0; width: ${SIDE + B}mm; } .front > img:first-child, .inside { width: 100%; height: 100%; object-fit: cover; display: block; } .front .logo { position: absolute; width: 80mm; left: ${(SIDE - 80) / 2}mm; top: ${B + 5}mm; }
.spine { left: ${B + SIDE}mm; width: ${SIZE.spine}mm; background: #1d1f24; } .spine img { position: absolute; width: 11mm; left: 1.5mm; top: ${B + 6}mm; } .spine b { position: absolute; left: 50%; top: 50%; white-space: nowrap; transform: translate(-50%, -50%) rotate(90deg); font: 700 21pt/1 Besley; }
.spine i { position: absolute; top: 0; bottom: 0; width: .35mm; background: #eeb045; } .spine i:last-child { right: 0; }
.back { left: 0; width: ${B + SIDE}mm; padding: ${B + 9}mm 10mm ${B + 7}mm ${B + 10}mm; background: linear-gradient(#1d1f2400 0, #1d1f24 34mm), url(${f.back}) top / 100% auto no-repeat #1d1f24; display: flex; flex-direction: column; }
.back h1 { font: 700 17.5pt/1.1 Besley; margin: 6mm 0 3mm; } .back h2 { font: 700 10.5pt/1.2 Besley; color: #eeb045; margin-bottom: 1mm; } .back p + p { margin-top: 1.6mm; } .shots { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.5mm; margin: 4mm 0 3mm; } .shots img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 1.2mm; border: .3mm solid #eeb045; display: block; }
.back ul { list-style: none; padding: 0; font: 700 8.6pt/1.35 Besley; } .back li { padding: .8mm 0 .8mm 5mm; position: relative; } .back li::before { content: ''; position: absolute; left: .5mm; top: 2.2mm; width: 1.8mm; height: 1.8mm; border-radius: 50%; background: #eeb045; }
.row { width: 100%; border-radius: 1.2mm; margin: auto 0 4mm; display: block; }
.need { border-top: .3mm solid #eeb045; padding-top: 2.5mm; } .need b { font: 700 9pt/1.3 Besley; } .small { font-size: 5.2pt; line-height: 1.4; color: #c9c4b8; margin-top: 2.5mm; }
</style></head><body>${page(1, t, 'out', `<div class="back"><h1>${t.h}</h1><h2>${t.story}</h2><p>${t.s}</p><p>${t.p}</p><div class="shots">${f.shots.map((s) => `<img src="${s}" alt="">`).join('')}</div><ul>${t.list.map((l) => `<li>${l}</li>`).join('')}</ul><img class="row" src="${f.row}" alt=""><div class="need"><b>${t.need}</b><p>${t.needs}</p></div><p class="small">${t.pics}<br>© 2026 ${esc(f.author)}. ${t.made}</p></div>
<div class="spine"><img src="${f.lion}" alt=""><b>${esc(BRAND.name)}</b><i></i><i></i></div><div class="front"><img src="${f.front}" alt=""><img class="logo" src="${f.logo}" alt=""></div>`)}${page(2, t, 'in', `<img class="inside" src="${f.inside}" alt="">`)}</body></html>`;
}
