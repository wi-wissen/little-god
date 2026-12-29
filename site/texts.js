// Texts of the game that the website uses as well (names of the lands), read in Node without the bundler.

import { readdirSync } from 'node:fs';

const load = async (lang) => { const at = new URL(`../src/i18n/${lang}/`, import.meta.url), all = await Promise.all(readdirSync(at).filter((f) => f.endsWith('.js')).map((f) => import(new URL(f, at)))); return Object.assign({}, ...all.map((m) => m.default)); };
export const DICTS = { de: await load('de'), en: await load('en') };
