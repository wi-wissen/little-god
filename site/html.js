// Small helpers for the markup of the pages. All pages are plain strings, made at build time.

import { readFileSync } from 'node:fs';

/** Sizes of the pictures, written by npm run site:pictures */
export const PICTURES = JSON.parse(readFileSync(new URL('../public/site/pictures.json', import.meta.url), 'utf8'));
export const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/**
 * An e-mail address that people can read and use, but that does not stand in the page as such: no mailto, no @, and words in between that nobody sees (style `x`).
 * Whoever strips the tags gets a wrong one. site/main.js makes a link of it as soon as somebody moves, touches or types.
 */
export function mail(address) {
  const [name, host] = address.split('@'), key = 23, code = [...new TextEncoder().encode(address)].map((b) => (b ^ key).toString(16).padStart(2, '0')).reverse().join(''), dots = (s) => esc(s).replaceAll('.', '<i class="x" aria-hidden="true">-no-spam</i>&#46;');
  return `<span class="mail" data-m="${code}">${dots(name)}<i class="x" aria-hidden="true">.not</i>&#64;<i class="x" aria-hidden="true">nowhere.</i>${dots(host)}</span>`;
}

const set = (name, type, root, max = Infinity) => PICTURES[name].widths.filter((w, i) => !i || w <= max).map((w) => `${root}site/${name}-${w}.${type} ${w}w`).join(', ');
const has = (name) => { if (!PICTURES[name]) throw new Error(`picture ${name} is missing: npm run site:pictures ${name}`); return PICTURES[name]; };

/**
 * A picture in both formats and all widths. `tall`: another picture for upright screens.
 * @param {string} root way to the root of the site @param {string} name @param {{ alt?: string, sizes?: string, eager?: boolean, cls?: string, tall?: string, late?: boolean, max?: number }} [o]
 *   late: only with script and only when it comes near, for what is of no use without script; max: nothing wider than this
 */
export function pic(root, name, { alt = '', sizes = '100vw', eager = false, cls = '', tall, late = false, max } = {}) {
  const p = has(name), last = p.widths.at(-1), sources = [];
  if (tall) { has(tall); for (const t of ['avif', 'webp']) sources.push(`<source media="(max-aspect-ratio: 4/5)" type="image/${t}" srcset="${set(tall, t, root)}" sizes="${sizes}">`); }
  sources.push(`<source type="image/avif" ${late ? 'data-' : ''}srcset="${set(name, 'avif', root, max)}" sizes="${sizes}">`);
  return `<picture${cls ? ` class="${cls}"` : ''}>${sources.join('')}<img ${late ? 'data-' : ''}src="${root}site/${name}-${p.thin || (max ? p.widths[0] : last)}.webp" ${p.thin ? '' : `${late ? 'data-' : ''}srcset="${set(name, 'webp', root, max)}" sizes="${sizes}" `}width="${p.w}" height="${p.h}" alt="${esc(alt)}" draggable="false" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
}
