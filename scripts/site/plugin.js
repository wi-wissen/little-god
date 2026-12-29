// Vite: makes all pages of the website (site/) and the two of the game (site/play.html) as entries of the build, without files of their own, and serves them while developing.
// VITE_SITE_URL: address the site will have (search engines and link previews need whole addresses). VITE_ROOMS: page "playing together".
// LEGAL_NAME, LEGAL_ADDRESS, LEGAL_EMAIL, LEGAL_HOST (.env.local or the environment, never committed): the legal notice; without them there is no such page.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { loadEnv } from 'vite';
import { LANGS, MOVED, ROUTES, pagesOf, up } from '../../site/routes.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, ''), LEGAL = ['LEGAL_NAME', 'LEGAL_ADDRESS', 'LEGAL_EMAIL'];
const script = (shell, id) => `<script type="module" src="${shell.entry(id)}"></script>`;
/** What this build has, from the environment. The parts of the address are separated by | */
export function facts(env = process.env) {
  const given = LEGAL.filter((k) => env[k]?.trim()), missing = LEGAL.filter((k) => !given.includes(k));
  if (given.length && missing.length) throw new Error(`The legal notice needs ${missing.join(', ')} as well`);
  const legal = given.length ? { name: env.LEGAL_NAME.trim(), address: env.LEGAL_ADDRESS.split('|').map((x) => x.trim()).filter(Boolean), email: env.LEGAL_EMAIL.trim(), host: env.LEGAL_HOST?.trim() || undefined } : null;
  return { site: env.VITE_SITE_URL || '', rooms: env.VITE_ROOMS || '', legal };
}
/** Folder → [page, language] */
export const table = (has) => new Map(pagesOf(has).flatMap((id) => LANGS.map((lang) => [ROUTES[id][lang], [id, lang]])));

/** The trailers lie in Git LFS (raw/trailer/), as address on the site → file. A plain clone has only pointers of a few bytes: then the site is built without them */
export const films = () => LANGS.map((l) => [`site/trailer-${l}.mp4`, join(ROOT, `raw/trailer/trailer-${l}.mp4`)]).filter(([, f]) => existsSync(f) && statSync(f).size > 1e5);

/** What stands at an old address: it sends on at once, to the same paragraph; search engines understand it as moved */
export const moved = (folder) => { const [id, lang] = MOVED[folder], to = up(folder) + ROUTES[id][lang]; return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${to}</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><script>location.replace(${JSON.stringify(to)} + location.hash)</script></head><body><a href="${to}">${to}</a></body></html>`; };

export function site() {
  let has, pages, dev = false;
  const file = (folder) => join(ROOT, folder, 'index.html'), byFile = (id) => [...pages].find(([folder]) => file(folder) === id);
  const load = async (fresh) => import(`${pathToFileURL(join(ROOT, 'site/shell.js')).href}${fresh ? `?t=${Date.now()}` : ''}`);
  const html = async (id, lang, fresh) => { const shell = await load(fresh); return id === 'play' ? shell.play(readFileSync(join(ROOT, 'site/play.html'), 'utf8'), lang, has) : shell.render(id, lang, has); };
  return {
    name: 'site', enforce: 'pre',
    config(c, { command, mode }) {
      has = facts({ ...loadEnv(mode, ROOT, ['VITE_', 'LEGAL_']), ...process.env }); pages = table(has); dev = command === 'serve';
      return { appType: 'mpa', build: { rollupOptions: { input: Object.fromEntries([...pages].map(([folder, [id, lang]]) => [`${id}-${lang}`, file(folder)])) } } };
    },
    buildStart() { if (!dev && !has.legal) this.warn('LEGAL_NAME, LEGAL_ADDRESS and LEGAL_EMAIL are not set: the legal notice and the page on privacy are left out (.env.example).'); if (!dev && !has.site) this.warn('VITE_SITE_URL is not set: no sitemap, and links to the other language and preview pictures stay relative.'); },
    resolveId(id) { const page = !id.includes('html-proxy') && byFile(id.split('?')[0]); return page ? file(page[0]) : null; },
    // The bundler sees only the script of a page and names its files; the markup itself is put around them untouched afterwards
    async load(id) { const page = byFile(id); return page ? (page[1][0] === 'play' ? html('play', page[1][1]) : `<!doctype html><html><head>${script(await load(), page[1][0])}</head><body></body></html>`) : null; },
    transformIndexHtml: { order: 'post', async handler(made, ctx) { const page = byFile(ctx.filename); if (dev || !page || page[1][0] === 'play') return made; return (await html(page[1][0], page[1][1])).replace(script(await load(), page[1][0]), /<head>([^]*)<\/head>/.exec(made)[1].trim()); } },
    // The game lies one folder deeper than what it loads: data-root of its page (site/play.html) leads back, in place of the fixed base of the bundler
    transform: { filter: { id: /\/src\/.*\.(js|vue)/, code: 'BASE_URL' }, handler: (code) => ({ code: code.replace(/import\.meta\.env\??\.BASE_URL/g, "(globalThis.document?.documentElement.dataset.root ?? './')"), map: null }) },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [path, query = ''] = req.url.split('?'), folder = path.replace(/^\//, '').replace(/index\.html$/, ''), page = pages.get(folder);
        if (pages.has(`${folder}/`)) { res.writeHead(302, { Location: `/${folder}/${query && `?${query}`}` }); return res.end(); }
        if (folder in MOVED) { res.setHeader('Content-Type', 'text/html'); return res.end(moved(folder)); }
        if (!page && /search\.json$/.test(folder)) { const all = (await load(true)).searches(has); if (folder in all) { res.setHeader('Content-Type', 'application/json'); return res.end(all[folder]); } }
        const film = films().find(([name]) => name === folder); if (film) { res.setHeader('Content-Type', 'video/mp4'); return res.end(readFileSync(film[1])); }
        if (!page) return next();
        try { res.setHeader('Content-Type', 'text/html'); return res.end(await server.transformIndexHtml(`/${folder}index.html`, await html(page[0], page[1], true))); } catch (e) { return next(e); }
      });
    },
    async generateBundle() {
      const there = films(); for (const [fileName, file] of there) this.emitFile({ type: 'asset', fileName, source: readFileSync(file) }); if (there.length < LANGS.length) this.warn('The trailers are missing: git lfs pull --include "raw/trailer/*" --exclude ""');
      this.emitFile({ type: 'asset', fileName: '404.html', source: (await load()).render404(has) });
      for (const [fileName, source] of Object.entries((await load()).searches(has))) this.emitFile({ type: 'asset', fileName, source });
      for (const folder in MOVED) this.emitFile({ type: 'asset', fileName: `${folder}index.html`, source: moved(folder) });
      if (!has.site) return;
      const base = has.site.replace(/\/*$/, '/'), urls = pagesOf(has).filter((id) => id !== 'play').flatMap((id) => LANGS.map((l) => `<url><loc>${base}${ROUTES[id][l]}</loc>${LANGS.map((k) => `<xhtml:link rel="alternate" hreflang="${k}" href="${base}${ROUTES[id][k]}"/>`).join('')}</url>`));
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>\n` });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n` });
    },
  };
}
