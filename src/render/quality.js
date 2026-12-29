// Graphics levels, chosen automatically (phone → low, software GPU → low, otherwise medium; low where it was too slow before), overridable by ?quality= or the settings.
// While the game runs, game/pace.js fits the number of pixels to the machine.

import { BRAND } from '../brand.js';

const KEY = `${BRAND.storage}.quality`, SLOW_KEY = `${KEY}.slow`;
export const TIERS = ['low', 'medium', 'high'];
/** scatter: density of decoration; detail: fine shading and additional effects
 *  finish: parts of finish.js; shade 1 full size, 0.5 half the size */
export const PRESETS = {
  low: { tier: 'low', maxPixelRatio: 1.25, antialias: false, shadows: false, shadowMapSize: 1024, scatter: 0.3, detail: false, finish: null },
  medium: { tier: 'medium', maxPixelRatio: 1.5, antialias: true, shadows: true, shadowMapSize: 2048, scatter: 0.65, detail: true, finish: { shade: 0.5, around: 1, glow: 1, tone: 1 } },
  high: { tier: 'high', maxPixelRatio: 2, antialias: true, shadows: true, shadowMapSize: 4096, scatter: 1, detail: true, finish: { shade: 1, around: 1, glow: 1, tone: 1 } },
};

let gpu;
/** Asked once: every question needs a graphics context of its own */
export function gpuName() { return (gpu ??= askGpu()); }
function askGpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch { return ''; }
}

export function storedTier() { try { const t = localStorage.getItem(KEY); return TIERS.includes(t) ? t : null; } catch { return null; } }
/** @param {string|null} tier null: automatic */
export function storeTier(tier) { try { if (tier) localStorage.setItem(KEY, tier); else localStorage.removeItem(KEY); } catch { /* private mode */ } }

/** Was the automatic level too much for this machine? Remembered with the name of its graphics card: another one is asked anew. */
export function wasSlow() { try { return localStorage.getItem(SLOW_KEY) === `1 ${gpuName()}`; } catch { return false; } }
export function storeSlow() { try { localStorage.setItem(SLOW_KEY, `1 ${gpuName()}`); return true; } catch { return false; /* private mode */ } }

/** The level the pictures and shaders of this page were made for. They are kept from land to land, so another level needs a new page. @type {string} */
let loaded = '';
export const loadedTier = () => loaded;

/** auto: nobody has chosen; fixed: the address has, nothing is offered or changed. @returns {any} one of PRESETS with auto and fixed */
export function pickQuality(params = new URLSearchParams(location.search)) {
  const q = choose(params); loaded ||= q.tier; return q;
}
function choose(params) {
  const asked = params.get('quality'), wish = asked ?? storedTier();
  if (TIERS.includes(wish)) return { ...PRESETS[wish], auto: false, fixed: wish === asked };
  const low = /swiftshader|llvmpipe|softpipe|software/i.test(gpuName()) || matchMedia('(pointer: coarse)').matches || wasSlow();
  return { ...PRESETS[low ? 'low' : 'medium'], auto: true, fixed: false };
}
