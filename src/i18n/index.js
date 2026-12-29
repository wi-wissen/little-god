// Texts: flat keys per area in de/*.js and en/*.js. The simulation only delivers ids and codes; words that stand in the script of a land
// are found under the same kind of keys (sim/scripting/texts.js).

import { reactive } from 'vue';
import { BRAND } from '../brand.js';
import { isTold, wordsOf } from '../sim/scripting/texts.js';
import { VOICES } from './voices.js';

const load = (mods) => Object.assign({}, ...Object.values(mods).map((m) => m.default));
export const LANGS = ['en', 'de'];
export const DICTS = {
  de: load(import.meta.glob('./de/*.js', { eager: true })),
  en: load(import.meta.glob('./en/*.js', { eager: true })),
};
const KEY = `${BRAND.storage}.lang`;

/** Address (?lang=de, then the page: /play/ or /spielen/) before stored choice before browser language; English is the fallback. */
export function pickLang({ search = globalThis.location?.search ?? '', stored = read(), browser = globalThis.navigator?.language ?? 'en', page = globalThis.document?.documentElement?.dataset?.lang ?? '' } = {}) {
  const url = new URLSearchParams(search).get('lang');
  if (LANGS.includes(url)) return url;
  if (LANGS.includes(page)) return page;
  if (LANGS.includes(stored)) return stored;
  return browser.toLowerCase().startsWith('de') ? 'de' : 'en';
}
function read() { try { return globalThis.localStorage?.getItem(KEY) ?? null; } catch { return null; } }

export const i18n = reactive({ lang: pickLang() });

export function setLang(lang) {
  if (!LANGS.includes(lang)) return;
  i18n.lang = lang;
  if (globalThis.document) document.documentElement.lang = lang;
  // the page of the same game in this language, so that a reload or a copied address stays in it
  const page = globalThis.document?.querySelector?.(`link[hreflang=${lang}]`)?.getAttribute('href');
  if (page && document.documentElement.dataset.lang !== lang) { document.documentElement.dataset.lang = lang; const q = new URLSearchParams(location.search); q.delete('lang'); history.replaceState(history.state, '', `${new URL(page, location.href).pathname}${q.size ? `?${q}` : ''}${location.hash}`); }
  try { globalThis.localStorage?.setItem(KEY, lang); } catch { /* private mode */ }
}

const fill = (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => p[k] ?? m) : s);
export const has = (key) => key in DICTS.en || wordsOf(key, 'en') !== undefined;
/** What stands where the author of a script wrote nothing: a word for the title, the name of a speaker, or silence. undefined: no key of a story */
function untold(key, lang) {
  if (key.startsWith('who.')) { const name = key.slice(4).replace(/_/g, ' '); return name.charAt(0).toUpperCase() + name.slice(1); }
  if (!isTold(key.replace(/^ui\.way\./, ''))) return undefined;
  return !key.endsWith('.name') ? '' : t(/\.(goal|hold|last)\.name$/.test(key) ? 'quest.kind.gold' : 'ui.quest.some', null, lang);
}
/** A title of a story; "…" is what the editor puts where nobody has written anything yet */
const written = (key, lang) => { const w = wordsOf(key, lang); return w === '…' && key.endsWith('.name') ? undefined : w; };
/** Text for a key; missing keys show themselves, except those of a story. */
export const t = (key, params, lang = i18n.lang) => fill(VOICES[key]?.[lang === 'de' ? 0 : 1] ?? DICTS[lang]?.[key] ?? DICTS.en[key] ?? written(key, lang) ?? untold(String(key), lang) ?? key, params);
/** Bilingual object { de, en } from land files. */
export const tr = (text, params, lang = i18n.lang) => (text == null ? '' : fill(typeof text === 'string' ? text : text[lang] ?? text.en, params));

/**
 * An error of the scripting language as text: "NameError in line 3: I do not know the name …"
 * @param {any} e { code, kind, params?, line? } from ScriptError.toJSON(), or the LandError of a land that could not be read @param {{ section?: string, line?: number }} [where] in the editor
 * @param {string} [lang]
 */
export function scriptErrorText(e, where = {}, lang = i18n.lang) {
  if (!e) return { title: '', text: '' };
  if (e.script) return scriptErrorText(e.script, { section: `${e.part}.py`, ...where }, lang);
  const p = { ...e.params }, line = where.line ?? e.line, special = `${e.code}.${p.what ?? p.feature}`;
  if (/^(NEWLINE|EOF|INDENT|DEDENT)$/.test(p.got)) p.got = t(`script.token.${p.got.toLowerCase()}`, null, lang);
  let text = t(has(special) ? special : e.code, p, lang);
  if (p.suggestion) text += ` ${t('err.script.suggest', { name: p.suggestion }, lang)}`;
  const title = where.section ? t('err.script.whereSection', { kind: e.kind, section: where.section, line }, lang) : line ? t('err.script.where', { kind: e.kind, line }, lang) : e.kind;
  return { title, text: text.trim() };
}
/**
 * Mistakes and prints of a game as sentences, the oldest first. @param {{ tick: number, error?: any, text?: string }[]} report reportOf(sim), sim/scripting/report.js
 * @returns {{ tick: number, kind: 'error'|'print', line: number, title: string, text: string }[]} line of the script, 0 for a print
 */
export const scriptReport = (report, lang = i18n.lang) => report.map(({ tick, error, text = '' }) => (error ? { tick, kind: 'error', line: error.line ?? 0, ...scriptErrorText(error, {}, lang) } : { tick, kind: 'print', line: 0, title: '', text }));

export const I18nPlugin = { install(app) { Object.assign(app.config.globalProperties, { $t: (k, p) => t(k, p), $tr: (x, p) => tr(x, p), $i18n: i18n }); } };
