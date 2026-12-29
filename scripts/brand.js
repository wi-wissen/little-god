// Vite: puts the name and the colours of src/brand.js into the pages of the game and writes site.webmanifest.
import { BRAND, PAGE } from '../src/brand.js';

const FILE = 'site.webmanifest';
const icon = (src, size, more = {}) => ({ src: `brand/${src}`, sizes: `${size}x${size}`, type: 'image/png', ...more });
export const manifest = () => ({
  name: BRAND.name, short_name: BRAND.name, description: BRAND.tagline.en, start_url: './play/', scope: './', display: 'fullscreen', background_color: PAGE.dark, theme_color: PAGE.dark,
  icons: [icon('icon-192.png', 192), icon('icon-512.png', 512), icon('icon-maskable.png', 512, { purpose: 'maskable' })],
});
export const brand = () => ({
  name: 'brand',
  transformIndexHtml: (html) => html.replaceAll('%NAME%', BRAND.name).replaceAll('%LIGHT%', PAGE.light).replaceAll('%DARK%', PAGE.dark),
  configureServer(server) { server.middlewares.use((req, res, next) => { if (!req.url.split('?')[0].endsWith(FILE)) return next(); res.setHeader('Content-Type', 'application/manifest+json'); return res.end(JSON.stringify(manifest())); }); },
  generateBundle() { this.emitFile({ type: 'asset', fileName: FILE, source: JSON.stringify(manifest()) }); },
});
