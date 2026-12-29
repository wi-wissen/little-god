// The .py files of our lands as text: Vite puts them into the bundle, plain node (scripts/) reads them from the disk.

const read = (path) => {
  const { readFileSync } = /** @type {any} */ (globalThis).process.getBuiltinModule('node:fs');
  return readFileSync(new URL(path, import.meta.url), 'utf8');
};
const FILES = import.meta.env ? import.meta.glob('../lands/*/*.py', { query: '?raw', import: 'default', eager: true }) : null;
/** @param {string} land @param {'world'|'mission'} part */
export const sourceOf = (land, part) => { const path = `../lands/${land}/${part}.py`; return String(FILES ? FILES[path] ?? '' : read(path)).replace(/\r\n?/g, '\n'); };
